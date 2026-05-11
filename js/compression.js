// compression.js — 压缩引擎
import { loadImage, detectCategory, ensureLib, loadFFmpeg } from './converter.js';

export async function compressFile(file, opts, onProgress) {
  const category = detectCategory(file);
  if (category === 'image') return compressImage(file, opts, onProgress);
  if (category === 'pdf' || category === 'word' || category === 'excel') return compressDocument(file, onProgress);
  if (category === 'audio') return compressAudio(file, opts, onProgress);
  throw new Error('不支持的压缩类型');
}

async function compressImage(file, opts, onProgress) {
  onProgress(0.1);
  const img = await loadImage(file);
  onProgress(0.3);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  onProgress(0.6);
  let mime = file.type;
  let quality = opts.quality;
  if (opts.lossless) {
    mime = 'image/png';
    quality = 1;
  }
  const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, quality));
  onProgress(1);
  return blob;
}

async function compressDocument(file, onProgress) {
  await ensureLib('jszip');
  onProgress(0.1);
  const zip = await window.JSZip.loadAsync(file);
  onProgress(0.3);
  const newZip = new window.JSZip();
  const entries = Object.entries(zip.files);
  let done = 0;

  for (const [name, entry] of entries) {
    if (entry.dir) continue;
    try {
      const data = await entry.async('arraybuffer');
      newZip.file(name, data, { compression: 'DEFLATE', compressionOptions: { level: 9 } });
    } catch (e) {
      // 跳过无法读取的条目
    }
    done++;
    onProgress(0.3 + 0.6 * (done / entries.length));
  }

  const out = await newZip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } });
  onProgress(1);
  return out;
}

async function compressAudio(file, opts, onProgress) {
  const ff = await loadFFmpeg();
  onProgress(0.1);
  const mod = await import('https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/ffmpeg.min.js');
  const inputName = 'input.' + file.name.split('.').pop();
  const outputName = 'compressed.' + file.name.split('.').pop();
  ff.FS('writeFile', inputName, await mod.fetchFile(file));
  onProgress(0.3);
  const bitrate = Math.round(opts.quality * 320);
  await ff.run('-i', inputName, '-b:a', bitrate + 'k', '-y', outputName);
  onProgress(0.8);
  const data = ff.FS('readFile', outputName);
  ff.FS('unlink', inputName);
  ff.FS('unlink', outputName);
  onProgress(1);
  return new Blob([data.buffer], { type: file.type });
}
