/**
 * Sound Sentinel - QR-Code & Optical SDP Signaling Engine
 * Module 1: System Architecture & Core Topology
 */

/**
 * Compute a simple 32-bit CRC checksum for integrity validation
 */
export function crc32(str) {
  let crc = 0 ^ (-1);
  for (let i = 0; i < str.length; i++) {
    crc = (crc >>> 8) ^ TABLE[(crc ^ str.charCodeAt(i)) & 0xff];
  }
  return (crc ^ (-1)) >>> 0;
}

const TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  TABLE[i] = c;
}

/**
 * Base64 URL-safe encoding (no padding, replaces + with - and / with _)
 */
export function base64UrlEncode(str) {
  let base64;
  if (typeof Buffer !== 'undefined') {
    base64 = Buffer.from(str, 'utf-8').toString('base64');
  } else if (typeof btoa !== 'undefined') {
    base64 = btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) => String.fromCharCode('0x' + p1)));
  } else {
    throw new Error('Base64 encoding not supported in this environment');
  }
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Base64 URL-safe decoding
 */
export function base64UrlDecode(str) {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(base64, 'base64').toString('utf-8');
  } else if (typeof atob !== 'undefined') {
    const decoded = atob(base64);
    try {
      return decodeURIComponent(
        decoded
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
    } catch {
      return decoded;
    }
  }
  throw new Error('Base64 decoding not supported in this environment');
}

export class SDPSignaling {
  /**
   * Minify a WebRTC SDP offer or answer object for high-density QR representation
   */
  static compressSignalPayload(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Payload must be an object');
    }

    const jsonStr = JSON.stringify({
      n: payload.nodeId,
      l: payload.nodeLabel,
      r: payload.role,
      t: payload.type, // 'offer' | 'answer'
      s: payload.sdp ? payload.sdp.type : undefined,
      d: payload.sdp ? payload.sdp.sdp : undefined,
      c: payload.candidates || [],
      ts: Date.now(),
    });

    const encoded = base64UrlEncode(jsonStr);
    const checksum = crc32(jsonStr).toString(16).padStart(8, '0');
    return `SS1:${checksum}:${encoded}`;
  }

  /**
   * Decompress a QR-code signal string into a standard signaling payload
   */
  static decompressSignalPayload(compressedStr) {
    if (!compressedStr || typeof compressedStr !== 'string') {
      throw new Error('Compressed signal must be a non-empty string');
    }

    const parts = compressedStr.split(':');
    if (parts.length !== 3 || parts[0] !== 'SS1') {
      // Fallback: Check if it's raw JSON
      try {
        const parsed = JSON.parse(compressedStr);
        return parsed;
      } catch {
        throw new Error('Invalid Sound Sentinel QR signal header or format');
      }
    }

    const [, expectedChecksum, encodedData] = parts;
    const jsonStr = base64UrlDecode(encodedData);
    const actualChecksum = crc32(jsonStr).toString(16).padStart(8, '0');

    if (expectedChecksum !== actualChecksum) {
      throw new Error(`CRC32 checksum mismatch: expected ${expectedChecksum}, got ${actualChecksum}`);
    }

    const raw = JSON.parse(jsonStr);
    return {
      nodeId: raw.n,
      nodeLabel: raw.l,
      role: raw.r,
      type: raw.t,
      sdp: raw.d ? { type: raw.s || raw.t, sdp: raw.d } : null,
      candidates: raw.c || [],
      timestamp: raw.ts,
    };
  }

  /**
   * Helper to format human-readable connection status
   */
  static summarizePayload(payload) {
    return `[${payload.type?.toUpperCase() || 'SIGNAL'}] Node: ${payload.nodeLabel || payload.nodeId} (${payload.role || 'SENSOR'}) - Candidates: ${payload.candidates?.length || 0}`;
  }
}
