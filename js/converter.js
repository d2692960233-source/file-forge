// converter.js — 格式转换引擎

// === 公共工具 ===

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = URL.createObjectURL(file);
  });
}

export function detectCategory(file) {
  const t = file.type;
  const ext = file.name.split('.').pop().toLowerCase();
  if (t.startsWith('image/') || ['png','jpg','jpeg','webp','avif','bmp','svg','ico'].includes(ext)) return 'image';
  if (t.includes('pdf') || ext === 'pdf') return 'pdf';
  if (t.includes('word') || ['doc','docx'].includes(ext)) return 'word';
  if (t.includes('sheet') || t.includes('excel') || ['xls','xlsx'].includes(ext)) return 'excel';
  if (t.includes('csv') || ext === 'csv') return 'csv';
  if (t.includes('json') || ext === 'json') return 'json';
  if (ext === 'md') return 'markdown';
  if (t.startsWith('text/') || ext === 'txt') return 'text';
  if (t.startsWith('audio/') || ['mp3','wav','ogg','aac','flac','m4a'].includes(ext)) return 'audio';
  return 'unknown';
}

const libCache = {};
function loadScript(src) {
  if (libCache[src]) return libCache[src];
  libCache[src] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`加载库失败: ${src}`));
    document.head.appendChild(s);
  });
  return libCache[src];
}

export async function ensureLib(name) {
  if (name === 'pdflib' && !window.PDFLib) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js');
  }
  if (name === 'mammoth' && !window.mammoth) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
  }
  if (name === 'xlsx' && !window.XLSX) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  }
  if (name === 'marked' && !window.marked) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/marked/9.1.6/marked.min.js');
  }
  if (name === 'turndown' && !window.TurndownService) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/turndown/7.1.2/turndown.js');
  }
  if (name === 'jszip' && !window.JSZip) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  }
  if (name === 'pdfjs' && !window.pdfjsLib) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
}

// === 主转换入口 ===

export async function convertFile(file, targetFormat, onProgress) {
  const category = detectCategory(file);
  onProgress(0.05);
  if (category === 'image') return convertImage(file, targetFormat, onProgress);
  if (category === 'pdf') return convertPDF(file, targetFormat, onProgress);
  if (category === 'word') return convertWord(file, targetFormat, onProgress);
  if (category === 'excel' || category === 'csv' || category === 'json') return convertSpreadsheet(file, targetFormat, onProgress);
  if (category === 'markdown' || category === 'text') return convertText(file, targetFormat, onProgress);
  if (category === 'audio') return convertAudio(file, targetFormat, onProgress);
  throw new Error('不支持的格式');
}

// === 图片转换 ===

async function convertImage(file, format, onProgress) {
  onProgress(0.1);
  if (file.type === 'image/svg+xml' || file.name.endsWith('.svg')) {
    const svgText = await file.text();
    const blob = new Blob([svgText], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('SVG渲染失败'));
      i.src = url;
    });
    onProgress(0.5);
    const canvas = document.createElement('canvas');
    canvas.width = img.width || 512;
    canvas.height = img.height || 512;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const mime = format === 'png' ? 'image/png' : `image/${format}`;
    return new Promise(resolve => canvas.toBlob(resolve, mime));
  }
  const img = await loadImage(file);
  onProgress(0.4);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  canvas.getContext('2d').drawImage(img, 0, 0);
  onProgress(0.7);
  const mimeMap = { png: 'image/png', jpeg: 'image/jpeg', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/x-icon' };
  const mime = mimeMap[format] || `image/${format}`;
  const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, 0.92));
  onProgress(1);
  return blob;
}

// === PDF ===

async function convertPDF(file, format, onProgress) {
  await ensureLib('pdfjs');
  onProgress(0.1);
  const arrayBuf = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: arrayBuf }).promise;
  onProgress(0.3);

  if (format === 'png' || format === 'jpeg') {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    return new Promise(resolve => canvas.toBlob(resolve, `image/${format}`));
  }
  if (format === 'html' || format === 'txt') {
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map(it => it.str).join(' ') + '\n\n';
    }
    onProgress(0.9);
    if (format === 'html') return new Blob([`<!DOCTYPE html><html><body><pre>${text}</pre></body></html>`], { type: 'text/html' });
    return new Blob([text], { type: 'text/plain' });
  }
  throw new Error(`PDF不支持转换为 ${format}`);
}

// === Word ===

async function convertWord(file, format, onProgress) {
  await ensureLib('mammoth');
  onProgress(0.2);
  const arrayBuf = await file.arrayBuffer();
  const result = await window.mammoth.convertToHtml({ arrayBuffer: arrayBuf });
  const html = result.value;
  onProgress(0.6);
  if (format === 'html') return new Blob([html], { type: 'text/html' });
  if (format === 'txt') return new Blob([html.replace(/<[^>]+>/g, '')], { type: 'text/plain' });
  if (format === 'md') {
    await ensureLib('turndown');
    const td = new window.TurndownService();
    return new Blob([td.turndown(html)], { type: 'text/markdown' });
  }
  if (format === 'pdf') return htmlToPDF(html);
  throw new Error(`Word不支持转换为 ${format}`);
}

// === Excel/CSV/JSON ===

async function convertSpreadsheet(file, format, onProgress) {
  await ensureLib('xlsx');
  onProgress(0.2);
  const arrayBuf = await file.arrayBuffer();
  const wb = window.XLSX.read(arrayBuf, { type: 'array' });
  onProgress(0.5);

  if (format === 'csv') {
    const csv = window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
    return new Blob(['﻿' + csv], { type: 'text/csv' });
  }
  if (format === 'json') {
    const json = JSON.stringify(window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]), null, 2);
    return new Blob([json], { type: 'application/json' });
  }
  if (format === 'html') {
    const html = window.XLSX.utils.sheet_to_html(wb.Sheets[wb.SheetNames[0]]);
    return new Blob([html], { type: 'text/html' });
  }
  if (format === 'xlsx') {
    const text = await file.text();
    let data;
    try { data = JSON.parse(text); } catch { data = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]); }
    const newWb = window.XLSX.utils.book_new();
    const ws = window.XLSX.utils.json_to_sheet(Array.isArray(data) ? data : [data]);
    window.XLSX.utils.book_append_sheet(newWb, ws, 'Sheet1');
    const out = window.XLSX.write(newWb, { type: 'array', bookType: 'xlsx' });
    return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  throw new Error(`不支持转换为 ${format}`);
}

// === Markdown/Text ===

async function convertText(file, format, onProgress) {
  const text = await file.text();
  onProgress(0.3);
  await ensureLib('marked');
  if (format === 'html') return new Blob([window.marked.parse(text)], { type: 'text/html' });
  if (format === 'txt') return new Blob([text], { type: 'text/plain' });
  if (format === 'md') {
    // HTML → MD
    await ensureLib('turndown');
    const td = new window.TurndownService();
    return new Blob([td.turndown(text)], { type: 'text/markdown' });
  }
  if (format === 'pdf') return htmlToPDF(window.marked.parse(text));
  throw new Error(`不支持转换为 ${format}`);
}

// === HTML → PDF ===

async function htmlToPDF(html) {
  await ensureLib('pdflib');
  const { PDFDocument, rgb } = window.PDFLib;
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  const text = html.replace(/<[^>]+>/g, '').replace(/&[^;]+;/g, ' ').substring(0, 4000);
  const lines = text.split('\n').filter(l => l.trim());
  const fontSize = 10;
  const lineHeight = 14;
  const maxLines = Math.floor((page.getHeight() - 60) / lineHeight);
  lines.slice(0, maxLines).forEach((line, i) => {
    page.drawText(line.substring(0, 120), {
      x: 40, y: page.getHeight() - 50 - i * lineHeight,
      size: fontSize, color: rgb(0, 0, 0)
    });
  });
  const bytes = await doc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

// === 音频转换 ===

let ffmpeg = null;

async function loadFFmpeg() {
  if (ffmpeg) return ffmpeg;
  document.dispatchEvent(new CustomEvent('ffmpeg-loading', { detail: true }));
  const mod = await import('https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/ffmpeg.min.js');
  ffmpeg = mod.createFFmpeg({ log: false });
  await ffmpeg.load();
  document.dispatchEvent(new CustomEvent('ffmpeg-loading', { detail: false }));
  return ffmpeg;
}

async function convertAudio(file, format, onProgress) {
  const ff = await loadFFmpeg();
  onProgress(0.1);
  const mod = await import('https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/ffmpeg.min.js');
  const inputName = 'input.' + file.name.split('.').pop();
  const outputName = 'output.' + format;
  ff.FS('writeFile', inputName, await mod.fetchFile(file));
  onProgress(0.3);
  await ff.run('-i', inputName, '-y', outputName);
  onProgress(0.8);
  const data = ff.FS('readFile', outputName);
  ff.FS('unlink', inputName);
  ff.FS('unlink', outputName);
  onProgress(1);
  const mimeMap = { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', aac: 'audio/aac', flac: 'audio/flac', m4a: 'audio/mp4' };
  return new Blob([data.buffer], { type: mimeMap[format] || 'audio/mpeg' });
}

// 导出 ffmpeg 引用供压缩模块使用
export { loadFFmpeg };
