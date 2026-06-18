import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { readFile, unlink } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

/**
 * TTS API - เสียงผู้ชายไทย "Niwat" (Microsoft Edge Neural Voice)
 * ใช้ Python edge-tts ผ่าน child_process (ไม่ผ่าน webpack เลย)
 * 
 * GET /api/tts?text=สวัสดีครับ
 */
export async function GET(request: NextRequest) {
  const text = request.nextUrl.searchParams.get('text');
  
  if (!text) {
    return NextResponse.json({ error: 'Missing text parameter' }, { status: 400 });
  }

  const tmpId = crypto.randomBytes(8).toString('hex');
  const tmpFile = path.join(process.cwd(), `.next`, `tts-${tmpId}.mp3`);
  const workerScript = path.join(process.cwd(), 'scripts', 'tts-worker.mjs');

  try {
    await new Promise<void>((resolve, reject) => {
      execFile('node', [workerScript, text, tmpFile], { timeout: 30000 }, (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr || error.message));
        } else {
          resolve();
        }
      });
    });

    const audioBuffer = await readFile(tmpFile);
    unlink(tmpFile).catch(() => {});

    return new NextResponse(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error: any) {
    console.error('[TTS API] Error:', error.message);
    unlink(tmpFile).catch(() => {});
    return NextResponse.json({ error: 'TTS generation failed' }, { status: 500 });
  }
}
