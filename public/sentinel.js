import { AudioEngine } from '../src/sentinel/dsp/AudioEngine.js';
import { SentinelMeshManager } from '../src/sentinel/network/SentinelMeshManager.js';
import { SENTINEL_DEFAULTS, NODE_ROLES } from '../src/sentinel/core/constants.js';

// Application State
let audioEngine = null;
let meshManager = null;
let isNodeActive = false;
let animationFrame = null;

let thresholdDb = SENTINEL_DEFAULTS.DEFAULT_THRESHOLD_DB;
let peakDb = -100;
let breachCounter = 0;
let isBreached = false;
let auditLogs = [];

// DOM Elements
const toggleNodeBtn = document.getElementById('toggleNodeBtn');
const calibrateBtn = document.getElementById('calibrateBtn');
const thresholdSlider = document.getElementById('thresholdSlider');
const thresholdVal = document.getElementById('thresholdVal');
const liveDbDisplay = document.getElementById('liveDbDisplay');
const floorVal = document.getElementById('floorVal');
const peakVal = document.getElementById('peakVal');
const breachCountVal = document.getElementById('breachCountVal');
const peerCountVal = document.getElementById('peerCountVal');
const statusDot = document.getElementById('statusDot');
const systemStateBadge = document.getElementById('systemStateBadge');
const auditLogBox = document.getElementById('auditLogBox');
const canvas = document.getElementById('spectrumCanvas');
const canvasCtx = canvas.getContext('2d');

const pairNodeBtn = document.getElementById('pairNodeBtn');
const pairingModal = document.getElementById('pairingModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const qrOutputBox = document.getElementById('qrOutputBox');
const answerInput = document.getElementById('answerInput');
const submitAnswerBtn = document.getElementById('submitAnswerBtn');

// Canvas Setup
function resizeCanvas() {
  canvas.width = canvas.clientWidth * window.devicePixelRatio;
  canvas.height = canvas.clientHeight * window.devicePixelRatio;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Audit Logger
function addLogEntry(message, type = 'info') {
  const timeStr = new Date().toTimeString().split(' ')[0];
  auditLogs.unshift({ timestamp: timeStr, message, type });

  const line = document.createElement('div');
  line.className = 'log-line';
  
  const timeSpan = document.createElement('span');
  timeSpan.className = 'log-time';
  timeSpan.textContent = `[${timeStr}]`;

  const msgSpan = document.createElement('span');
  msgSpan.className = type === 'alert' ? 'log-alert' : 'log-info';
  msgSpan.textContent = message;

  line.appendChild(timeSpan);
  line.appendChild(msgSpan);
  auditLogBox.prepend(line);
}

// Render Loop (60 FPS)
function renderSpectrum() {
  if (!isNodeActive || !audioEngine) return;

  const dataArray = audioEngine.getFrequencyData();
  const metrics = audioEngine.getMetrics();
  const currentDb = metrics.currentDb;

  if (currentDb > peakDb) {
    peakDb = currentDb;
    peakVal.textContent = `${peakDb} dB`;
  }

  liveDbDisplay.textContent = `${currentDb} dB`;

  // Breach Condition
  if (currentDb > thresholdDb && !isBreached) {
    isBreached = true;
    breachCounter++;
    breachCountVal.textContent = breachCounter;
    breachCountVal.style.color = 'var(--accent-red)';
    liveDbDisplay.className = 'metric-large breach';

    statusDot.classList.add('alert');
    systemStateBadge.textContent = 'ACOUSTIC BREACH';
    systemStateBadge.className = 'mode-badge breached';

    addLogEntry(`ACOUSTIC BREACH: ${currentDb} dB (Exceeded Threshold ${thresholdDb} dB)`, 'alert');

    if (meshManager) {
      meshManager.broadcastBreachAlert({ peakDb: currentDb, thresholdDb });
    }
  } else if (currentDb <= thresholdDb && isBreached) {
    isBreached = false;
    liveDbDisplay.className = 'metric-large';
    statusDot.classList.remove('alert');
    systemStateBadge.textContent = 'MONITOR ACTIVE';
    systemStateBadge.className = 'mode-badge';
  }

  // Canvas Drawing
  const width = canvas.width;
  const height = canvas.height;
  canvasCtx.clearRect(0, 0, width, height);

  const bufferLength = dataArray.length;
  const barWidth = (width / bufferLength) * 2.5;
  let barX = 0;

  for (let i = 0; i < bufferLength; i++) {
    let barHeight = (dataArray[i] / 255) * height;

    if (dataArray[i] > ((thresholdDb + 100) / 100) * 255) {
      canvasCtx.fillStyle = '#ef4444';
    } else if (dataArray[i] > ((thresholdDb + 85) / 100) * 255) {
      canvasCtx.fillStyle = '#f59e0b';
    } else {
      canvasCtx.fillStyle = '#10b981';
    }

    canvasCtx.fillRect(barX, height - barHeight, barWidth - 1, barHeight);
    barX += barWidth;
  }

  // Threshold Line
  let thresholdY = height - (((thresholdDb + 100) / 100) * height);
  canvasCtx.strokeStyle = '#f59e0b';
  canvasCtx.lineWidth = 2 * window.devicePixelRatio;
  canvasCtx.beginPath();
  canvasCtx.setLineDash([4, 4]);
  canvasCtx.moveTo(0, thresholdY);
  canvasCtx.lineTo(width, thresholdY);
  canvasCtx.stroke();

  animationFrame = requestAnimationFrame(renderSpectrum);
}

// Node Toggle
toggleNodeBtn.addEventListener('click', async () => {
  if (!isNodeActive) {
    try {
      audioEngine = new AudioEngine({ thresholdDb });
      await audioEngine.init();
      audioEngine.start();

      meshManager = new SentinelMeshManager({ role: NODE_ROLES.SENSOR_PERIMETER });
      meshManager.start();

      meshManager.on('peer:connected', () => {
        peerCountVal.textContent = `${meshManager.peers.size} Peers`;
      });

      isNodeActive = true;
      toggleNodeBtn.textContent = 'Deactivate Node';
      toggleNodeBtn.className = 'btn-red';
      calibrateBtn.disabled = false;
      systemStateBadge.textContent = 'MONITOR ACTIVE';
      addLogEntry('Sensor Node 01 activated.');

      renderSpectrum();
    } catch (err) {
      addLogEntry(`Audio Engine Error: ${err.message}`, 'alert');
    }
  } else {
    isNodeActive = false;
    if (audioEngine) audioEngine.stop();
    if (meshManager) meshManager.stop();
    cancelAnimationFrame(animationFrame);

    toggleNodeBtn.textContent = 'Activate Node';
    toggleNodeBtn.className = 'btn-green';
    calibrateBtn.disabled = true;
    systemStateBadge.textContent = 'SYSTEM OFF';
    addLogEntry('Sensor Node deactivated.');
  }
});

// Threshold Slider
thresholdSlider.addEventListener('input', (e) => {
  thresholdDb = parseInt(e.target.value, 10);
  thresholdVal.textContent = `${thresholdDb} dB`;
  if (audioEngine) audioEngine.setThreshold(thresholdDb);
});

// Room Tone Calibration
calibrateBtn.addEventListener('click', async () => {
  if (!audioEngine) return;
  addLogEntry('Calibrating baseline room tone (2.0s)...');
  const result = await audioEngine.calibrateRoomTone();
  floorVal.textContent = `${result.noiseFloorDb} dB`;
  thresholdDb = result.recommendedThresholdDb;
  thresholdSlider.value = thresholdDb;
  thresholdVal.textContent = `${thresholdDb} dB`;
  addLogEntry(`Calibration complete. Floor set to ${result.noiseFloorDb} dB. Threshold auto-set to ${thresholdDb} dB.`);
});

// Reset Counters
document.getElementById('resetCountersBtn').addEventListener('click', () => {
  breachCounter = 0;
  peakDb = -100;
  breachCountVal.textContent = '0';
  breachCountVal.style.color = 'var(--accent-green)';
  peakVal.textContent = '-80 dB';
  addLogEntry('Diagnostic counters reset.');
});

// Export CSV Audit Log
document.getElementById('exportCsvBtn').addEventListener('click', () => {
  if (auditLogs.length === 0) return;
  const csvContent = 'data:text/csv;charset=utf-8,' +
    'Timestamp,Type,Message\n' +
    auditLogs.map(e => `"${e.timestamp}","${e.type}","${e.message.replace(/"/g, '""')}"`).join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `Sound_Sentinel_Audit_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// QR Pairing Modal
pairNodeBtn.addEventListener('click', async () => {
  if (!meshManager) {
    meshManager = new SentinelMeshManager();
    meshManager.start();
  }
  const offer = await meshManager.createPairingOffer();
  qrOutputBox.textContent = offer.compressedStr;
  pairingModal.classList.add('active');
});

closeModalBtn.addEventListener('click', () => {
  pairingModal.classList.remove('active');
});

submitAnswerBtn.addEventListener('click', async () => {
  const answerStr = answerInput.value.trim();
  if (answerStr && meshManager) {
    try {
      await meshManager.acceptPairingAnswer(answerStr);
      addLogEntry('Peer paired successfully via SDP Signal token.', 'info');
      pairingModal.classList.remove('active');
      answerInput.value = '';
    } catch (err) {
      alert(`Pairing Error: ${err.message}`);
    }
  }
});

// Register PWA Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(err => {
    console.log('Service Worker registration skipped/failed:', err.message);
  });
}
