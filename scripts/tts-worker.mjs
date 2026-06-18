#!/usr/bin/env node

/**
 * TTS Worker - ใช้ Python edge-tts (เสถียร 100%)
 * 
 * Usage: node scripts/tts-worker.mjs "ข้อความ" "/path/to/output.mp3"
 */

import { execFile } from 'child_process';
import { existsSync } from 'fs';

const text = process.argv[2];
const outputPath = process.argv[3];

if (!text || !outputPath) {
  console.error('Usage: node tts-worker.mjs "text" "output.mp3"');
  process.exit(1);
}

// ค้นหา edge-tts CLI
const possiblePaths = [
  '/Users/maxky/Library/Python/3.9/bin/edge-tts',
  '/usr/local/bin/edge-tts',
  '/opt/homebrew/bin/edge-tts',
];

let edgeTtsPath = 'edge-tts';
for (const p of possiblePaths) {
  if (existsSync(p)) {
    edgeTtsPath = p;
    break;
  }
}

execFile(edgeTtsPath, [
  '--voice', 'th-TH-NiwatNeural',
  '--text', text,
  '--write-media', outputPath,
], { timeout: 30000 }, (error, stdout, stderr) => {
  if (error) {
    console.error('TTS Error:', error.message);
    process.exit(1);
  }
  console.log('OK');
  process.exit(0);
});
