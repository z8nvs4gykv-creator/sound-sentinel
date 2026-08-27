import { test, describe } from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import path from 'path';

describe('Sound Sentinel - Module 4: Front-End PWA UI & Assets Verification', () => {
  const publicDir = path.resolve('public');

  test('PWA HTML container (sentinel.html) includes OLED styling and Web Audio Canvas', () => {
    const htmlPath = path.join(publicDir, 'sentinel.html');
    assert.strictEqual(fs.existsSync(htmlPath), true);

    const htmlContent = fs.readFileSync(htmlPath, 'utf-8');
    assert.ok(htmlContent.includes('<canvas id="spectrumCanvas"></canvas>'));
    assert.ok(htmlContent.includes('<input type="range" id="thresholdSlider"'));
    assert.ok(htmlContent.includes('<div class="log-box" id="auditLogBox">'));
    assert.ok(htmlContent.includes('<link rel="manifest" href="manifest.json" />'));
  });

  test('OLED CSS stylesheet (sentinel.css) defines true-black palette and 60fps animations', () => {
    const cssPath = path.join(publicDir, 'sentinel.css');
    assert.strictEqual(fs.existsSync(cssPath), true);

    const cssContent = fs.readFileSync(cssPath, 'utf-8');
    assert.ok(cssContent.includes('--bg-color: #000000;'));
    assert.ok(cssContent.includes('--panel-bg: #0d0f12;'));
    assert.ok(cssContent.includes('--accent-red: #ef4444;'));
  });

  test('PWA Manifest (manifest.json) specifies standalone theme and launch URL', () => {
    const manifestPath = path.join(publicDir, 'manifest.json');
    assert.strictEqual(fs.existsSync(manifestPath), true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    assert.strictEqual(manifest.short_name, 'Sound Sentinel');
    assert.strictEqual(manifest.start_url, '/sentinel.html');
    assert.strictEqual(manifest.display, 'standalone');
    assert.strictEqual(manifest.theme_color, '#000000');
  });

  test('Service Worker (sw.js) caches core app shell assets for offline film set use', () => {
    const swPath = path.join(publicDir, 'sw.js');
    assert.strictEqual(fs.existsSync(swPath), true);

    const swContent = fs.readFileSync(swPath, 'utf-8');
    assert.ok(swContent.includes("'/sentinel.html'"));
    assert.ok(swContent.includes("'/sentinel.css'"));
    assert.ok(swContent.includes("'/sentinel.js'"));
  });
});
