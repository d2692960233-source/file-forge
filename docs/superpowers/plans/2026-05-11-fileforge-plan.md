# FileForge 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个纯前端全能文件转换器 PWA，支持图片/文档/音频格式转换、无损压缩和去水印

**Architecture:** 单页面应用，模块化 JS 文件，CDN 加载第三方库，所有处理在浏览器本地完成。通过 Service Worker 实现离线缓存和 PWA 安装。

**Tech Stack:** Vanilla HTML/CSS/JS, Canvas API, PDF-lib, pdf.js, mammoth.js, SheetJS, marked, JSZip, FFmpeg.wasm, Service Worker API

---

## 文件结构

```
file-converter/
├── index.html                    # 主页面，单页应用入口
├── css/
│   └── style.css                 # 全部样式，暗色极简主题
├── js/
│   ├── app.js                    # 主控：文件检测 + 操作路由 + 库加载
│   ├── converter.js              # 格式转换：图片/文档/音频
│   ├── compression.js            # 压缩：图片/文档/音频
│   ├── watermark.js              # 去水印：图片框选+PDF水印移除
│   ├── ui.js                     # UI：拖拽/文件列表/进度/下载/通知
│   └── pwa.js                    # PWA注册 + 安装提示
├── sw.js                         # Service Worker
├── manifest.json                 # PWA清单
└── assets/
    └── icons/
        ├── icon-192.png
        └── icon-512.png
```

---

### Task 1: 项目脚手架与基础 HTML

**Files:**
- Create: `index.html`
- Create: `manifest.json`
- Create: `sw.js` (骨架)
- Create: `assets/icons/icon-192.png`
- Create: `assets/icons/icon-512.png`

- [ ] **Step 1: 创建项目目录**

```bash
mkdir -p /c/Users/26929/Desktop/file-converter/{css,js,assets/icons}
```

- [ ] **Step 2: 编写 manifest.json**

```json
{
  "name": "FileForge - 全能文件转换器",
  "short_name": "FileForge",
  "description": "图片/文档/音频格式转换、无损压缩、去水印",
  "start_url": ".",
  "display": "standalone",
  "background_color": "#0d1117",
  "theme_color": "#0d1117",
  "icons": [
    { "src": "assets/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "assets/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

- [ ] **Step 3: 编写 sw.js 骨架**

```javascript
const CACHE = 'fileforge-v1';
const CDN_URLS = [
  'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/marked/9.1.6/marked.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/turndown/7.1.2/turndown.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CDN_URLS)));
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res.ok && e.request.url.includes('unpkg.com')) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }))
  );
});
```

- [ ] **Step 4: 编写 index.html 基础结构**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FileForge - 全能文件转换器</title>
  <link rel="stylesheet" href="css/style.css">
  <link rel="manifest" href="manifest.json">
  <meta name="theme-color" content="#0d1117">
</head>
<body>
  <header id="header">
    <h1>⚡ FileForge</h1>
    <p>图片 · 文档 · 音频 · 工具箱</p>
  </header>

  <main id="main">
    <section id="drop-zone">
      <div class="drop-content">
        <svg><!-- 上传图标 --></svg>
        <p>拖拽文件到此处</p>
        <span>或点击选择文件</span>
        <input type="file" id="file-input" multiple hidden>
      </div>
    </section>

    <section id="toolbar">
      <button data-mode="convert" class="active">格式转换</button>
      <button data-mode="compress">无损压缩</button>
      <button data-mode="watermark">去水印</button>
      <button data-mode="tools">工具箱</button>
    </section>

    <section id="file-list"></section>
    <section id="operation-panel"></section>
    <section id="result-panel"></section>
  </main>

  <footer>所有处理在本地完成，文件不上传任何服务器</footer>

  <script type="module" src="js/app.js"></script>
</body>
</html>
```

- [ ] **Step 5: 生成 PWA 图标（SVG 转 PNG 占位）**

用 Canvas 生成简单的 SVG 图标：一个⚡闪电符号在深色背景上。

```bash
# 创建简易占位图标（后续可替换）
```

- [ ] **Step 6: 验证**

```bash
ls -la /c/Users/26929/Desktop/file-converter/
```

---

### Task 2: CSS 样式 — 暗色极简主题

**Files:**
- Create: `css/style.css`

- [ ] **Step 1: 编写 CSS 基础变量和重置**

```css
:root {
  --bg: #0d1117;
  --surface: #161b22;
  --border: #30363d;
  --text: #e6edf3;
  --text-secondary: #8b949e;
  --accent: #3b82f6;
  --accent-glow: rgba(59, 130, 246, 0.15);
  --danger: #f85149;
  --success: #3fb950;
  --radius: 12px;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
```

- [ ] **Step 2: 编写 header 样式**

```css
#header {
  text-align: center;
  padding: 32px 16px 16px;
}
#header h1 { font-size: 1.75rem; font-weight: 600; letter-spacing: -0.5px; }
#header p { color: var(--text-secondary); font-size: 0.875rem; margin-top: 4px; }
```

- [ ] **Step 3: 编写拖拽区样式**

```css
#drop-zone {
  margin: 16px 24px;
  border: 2px dashed var(--border);
  border-radius: var(--radius);
  padding: 64px 24px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s;
}
#drop-zone:hover, #drop-zone.drag-over {
  border-color: var(--accent);
  background: var(--accent-glow);
}
.drop-content svg { width: 48px; height: 48px; color: var(--text-secondary); margin-bottom: 12px; }
.drop-content p { font-size: 1.125rem; margin-bottom: 4px; }
.drop-content span { color: var(--text-secondary); font-size: 0.8rem; }
```

- [ ] **Step 4: 编写工具栏样式**

```css
#toolbar {
  display: flex;
  gap: 8px;
  margin: 0 24px 16px;
  flex-wrap: wrap;
}
#toolbar button {
  padding: 8px 20px;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--surface);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.2s;
}
#toolbar button:hover { border-color: var(--accent); color: var(--text); }
#toolbar button.active { background: var(--accent); border-color: var(--accent); color: #fff; }
```

- [ ] **Step 5: 编写文件列表、操作面板、结果面板样式**

```css
#file-list { margin: 0 24px 12px; display: flex; flex-wrap: wrap; gap: 8px; }
.file-chip {
  display: flex; align-items: center; gap: 8px;
  padding: 6px 12px; background: var(--surface); border: 1px solid var(--border);
  border-radius: 8px; font-size: 0.8rem;
}
.file-chip .remove { cursor: pointer; color: var(--text-secondary); }
.file-chip .remove:hover { color: var(--danger); }

#operation-panel { margin: 0 24px 16px; }
#result-panel { margin: 0 24px 24px; flex: 1; }

.format-grid { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.format-btn {
  padding: 6px 14px; border: 1px solid var(--border); border-radius: 6px;
  background: transparent; color: var(--text); cursor: pointer; font-size: 0.8rem;
  transition: all 0.2s;
}
.format-btn:hover { border-color: var(--accent); }
.format-btn.selected { background: var(--accent); border-color: var(--accent); }
.format-btn:disabled { opacity: 0.3; cursor: not-allowed; }

.btn-primary {
  padding: 12px 32px; background: var(--accent); color: #fff;
  border: none; border-radius: 8px; font-size: 0.9rem; cursor: pointer;
  transition: opacity 0.2s; margin-top: 12px;
}
.btn-primary:hover { opacity: 0.9; }
.btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }

.progress-bar {
  height: 4px; background: var(--border); border-radius: 2px; margin-top: 8px;
  overflow: hidden;
}
.progress-bar .fill {
  height: 100%; background: var(--accent); border-radius: 2px; transition: width 0.3s;
}

.result-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px; background: var(--surface); border: 1px solid var(--border);
  border-radius: 8px; margin-top: 8px;
}
.result-item .download-btn {
  padding: 6px 16px; background: var(--success); color: #fff;
  border: none; border-radius: 6px; cursor: pointer; font-size: 0.8rem;
}

footer {
  text-align: center; padding: 16px; color: var(--text-secondary);
  font-size: 0.75rem; margin-top: auto;
}

@media (max-width: 640px) {
  #drop-zone { padding: 40px 16px; margin: 12px; }
  #toolbar, #file-list, #operation-panel, #result-panel { margin-left: 12px; margin-right: 12px; }
}
```

- [ ] **Step 6: 验证 — 在浏览器打开 index.html 检查外观**

---

### Task 3: UI 交互模块

**Files:**
- Create: `js/ui.js`

- [ ] **Step 1: 编写 ui.js — 拖拽上传**

```javascript
// ui.js - UI交互模块
export function initDropZone() {
  const zone = document.getElementById('drop-zone');
  const input = document.getElementById('file-input');

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
  });
  input.addEventListener('change', () => handleFiles(input.files));
}

function handleFiles(files) {
  const event = new CustomEvent('files-added', { detail: Array.from(files) });
  window.dispatchEvent(event);
}
```

- [ ] **Step 2: 编写文件列表渲染**

```javascript
export function renderFileList(files) {
  const container = document.getElementById('file-list');
  container.innerHTML = files.map((f, i) => `
    <div class="file-chip">
      <span>${getFileIcon(f.type)}</span>
      <span>${f.name}</span>
      <span style="color:var(--text-secondary)">${formatSize(f.size)}</span>
      <span class="remove" data-index="${i}">×</span>
    </div>
  `).join('');

  container.querySelectorAll('.remove').forEach(el => {
    el.addEventListener('click', () => {
      const i = parseInt(el.dataset.index);
      window.dispatchEvent(new CustomEvent('file-removed', { detail: i }));
    });
  });
}

export function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function getFileIcon(type) {
  if (type.startsWith('image/')) return '🖼️';
  if (type.includes('pdf')) return '📄';
  if (type.includes('word') || type.includes('document')) return '📝';
  if (type.includes('sheet') || type.includes('excel') || type.includes('csv')) return '📊';
  if (type.startsWith('audio/')) return '🎵';
  if (type.startsWith('text/')) return '📃';
  return '📎';
}
```

- [ ] **Step 3: 编写操作面板渲染**

```javascript
export function renderOperationPanel(mode, fileType, formats) {
  const panel = document.getElementById('operation-panel');
  if (mode === 'convert') {
    panel.innerHTML = `
      <p style="color:var(--text-secondary);font-size:0.85rem">选择目标格式：</p>
      <div class="format-grid">
        ${formats.map(f => `
          <button class="format-btn" data-format="${f}">${f.toUpperCase()}</button>
        `).join('')}
      </div>
      <button class="btn-primary" id="start-btn">开始转换</button>
    `;
  } else if (mode === 'compress') {
    panel.innerHTML = `
      <p style="color:var(--text-secondary);font-size:0.85rem">压缩质量：<span id="quality-label">85%</span></p>
      <input type="range" id="quality-slider" min="10" max="100" value="85" style="width:100%;max-width:300px">
      <label style="display:flex;align-items:center;gap:8px;margin-top:8px">
        <input type="checkbox" id="lossless-check"> 无损压缩
      </label>
      <button class="btn-primary" id="start-btn">开始压缩</button>
    `;
  } else if (mode === 'watermark') {
    panel.innerHTML = `
      <p style="color:var(--text-secondary);font-size:0.85rem">选择去水印方式：</p>
      <div class="format-grid">
        <button class="format-btn selected" data-method="inpaint">智能填充</button>
        <button class="format-btn" data-method="blur">区域模糊</button>
        <button class="format-btn" data-method="crop">裁剪去除</button>
      </div>
      <button class="btn-primary" id="start-btn">开始去水印</button>
    `;
    panel.querySelectorAll('.format-btn').forEach(b => {
      b.addEventListener('click', () => {
        panel.querySelectorAll('.format-btn').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
      });
    });
  }
}

export function getSelectedFormat() {
  const el = document.querySelector('#operation-panel .format-btn.selected');
  return el ? el.dataset.format || el.dataset.method : null;
}

export function getCompressOptions() {
  const quality = document.getElementById('quality-slider');
  const lossless = document.getElementById('lossless-check');
  return {
    quality: quality ? parseInt(quality.value) / 100 : 0.85,
    lossless: lossless ? lossless.checked : false
  };
}
```

- [ ] **Step 4: 编写结果面板和进度条**

```javascript
export function showProgress(percent) {
  let bar = document.querySelector('.progress-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'progress-bar';
    bar.innerHTML = '<div class="fill" style="width:0%"></div>';
    document.getElementById('result-panel').appendChild(bar);
  }
  bar.querySelector('.fill').style.width = percent + '%';
}

export function showResult(fileName, blob, originalSize) {
  const url = URL.createObjectURL(blob);
  const panel = document.getElementById('result-panel');
  panel.innerHTML = '';
  const div = document.createElement('div');
  div.className = 'result-item';
  const savings = originalSize ? ` ${formatSize(originalSize)} → ${formatSize(blob.size)}` : '';
  div.innerHTML = `
    <span>✅ ${fileName}${savings}</span>
    <div style="display:flex;gap:8px">
      <button class="download-btn" data-url="${url}" data-name="${fileName}">下载</button>
    </div>
  `;
  panel.appendChild(div);
  div.querySelector('.download-btn').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
  });
}

export function showError(msg) {
  const panel = document.getElementById('result-panel');
  panel.innerHTML = `<div class="result-item"><span>❌ ${msg}</span></div>`;
}

export function showNotification(msg, type = 'info') {
  const n = document.createElement('div');
  n.style = `position:fixed;bottom:24px;right:24px;padding:12px 24px;border-radius:8px;
    background:${type === 'error' ? 'var(--danger)' : 'var(--surface)'};
    color:var(--text);border:1px solid var(--border);z-index:1000;font-size:0.85rem`;
  n.textContent = msg;
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 3000);
}
```

- [ ] **Step 5: 编写工具栏模式切换**

```javascript
export function initToolbar() {
  document.getElementById('toolbar').addEventListener('click', e => {
    if (e.target.tagName !== 'BUTTON') return;
    document.querySelectorAll('#toolbar button').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    window.dispatchEvent(new CustomEvent('mode-changed', { detail: e.target.dataset.mode }));
  });
}
```

- [ ] **Step 6: 验证 — 浏览器打开 index.html，测试拖拽和点击切换**

---

### Task 4: 主控制器 app.js

**Files:**
- Create: `js/app.js`

- [ ] **Step 1: 编写 app.js — 文件状态管理和模式路由**

```javascript
// app.js - 主控制器
import { initDropZone, renderFileList, renderOperationPanel, showResult, showError, showProgress, initToolbar, getSelectedFormat, getCompressOptions, showNotification, formatSize } from './ui.js';
import { convertFile } from './converter.js';
import { compressFile } from './compression.js';
import { removeWatermark } from './watermark.js';
import { initPWA } from './pwa.js';

const state = {
  files: [],
  mode: 'convert',
  processing: false
};

function detectFileCategory(file) {
  const t = file.type;
  const ext = file.name.split('.').pop().toLowerCase();
  if (t.startsWith('image/') || ['png','jpg','jpeg','webp','avif','bmp','svg','ico'].includes(ext)) return 'image';
  if (t.includes('pdf') || ext === 'pdf') return 'pdf';
  if (t.includes('word') || t.includes('document') || ['doc','docx'].includes(ext)) return 'word';
  if (t.includes('sheet') || t.includes('excel') || ['xls','xlsx'].includes(ext)) return 'excel';
  if (t.includes('csv') || ext === 'csv') return 'csv';
  if (t.includes('json') || ext === 'json') return 'json';
  if (ext === 'md' || t.includes('markdown')) return 'markdown';
  if (t.startsWith('text/') || ext === 'txt') return 'text';
  if (t.startsWith('audio/') || ['mp3','wav','ogg','aac','flac','m4a'].includes(ext)) return 'audio';
  return 'unknown';
}

function getAvailableFormats(category) {
  const map = {
    image: ['png', 'jpeg', 'webp', 'avif', 'bmp', 'ico'],
    pdf: ['png', 'jpeg', 'html'],
    word: ['html', 'md', 'txt', 'pdf'],
    excel: ['csv', 'json', 'html'],
    csv: ['json', 'xlsx'],
    json: ['csv'],
    markdown: ['html', 'txt', 'pdf'],
    text: ['pdf', 'html', 'md'],
    audio: ['mp3', 'wav', 'ogg', 'aac', 'flac']
  };
  return map[category] || [];
}
```

- [ ] **Step 2: 编写事件监听和主处理流程**

```javascript
window.addEventListener('files-added', e => {
  state.files = [...state.files, ...e.detail];
  renderFileList(state.files);
  if (state.files.length === 1) {
    updateOperationPanel();
  }
});

window.addEventListener('file-removed', e => {
  state.files.splice(e.detail, 1);
  renderFileList(state.files);
  updateOperationPanel();
});

window.addEventListener('mode-changed', e => {
  state.mode = e.detail;
  updateOperationPanel();
});

function updateOperationPanel() {
  if (state.files.length === 0) {
    document.getElementById('operation-panel').innerHTML = '';
    return;
  }
  const category = detectFileCategory(state.files[0]);
  const formats = getAvailableFormats(category);
  renderOperationPanel(state.mode, category, formats);
}

document.addEventListener('click', e => {
  if (e.target.id === 'start-btn' && !state.processing) {
    processFiles();
  }
});

async function processFiles() {
  if (state.files.length === 0) return showNotification('请先选择文件', 'error');
  state.processing = true;
  document.getElementById('start-btn').disabled = true;

  try {
    showProgress(0);
    const file = state.files[0];
    let result;

    if (state.mode === 'convert') {
      const targetFormat = getSelectedFormat();
      if (!targetFormat) return showNotification('请选择目标格式', 'error');
      result = await convertFile(file, targetFormat, p => showProgress(p * 100));
    } else if (state.mode === 'compress') {
      const opts = getCompressOptions();
      result = await compressFile(file, opts, p => showProgress(p * 100));
    } else if (state.mode === 'watermark') {
      const method = getSelectedFormat();
      if (!method) return showNotification('请选择去水印方式', 'error');
      result = await removeWatermark(file, method, p => showProgress(p * 100));
    }

    const ext = state.mode === 'convert' ? getSelectedFormat() : file.name.split('.').pop();
    const outName = file.name.replace(/\.[^.]+$/, '') + '.' + ext;
    showResult(outName, result, file.size);
    showNotification('处理完成！');
  } catch (err) {
    console.error(err);
    showError(err.message || '处理失败，请检查文件格式');
  } finally {
    state.processing = false;
    document.getElementById('start-btn').disabled = false;
  }
}

// 初始化
initDropZone();
initToolbar();
initPWA();
```

- [ ] **Step 3: 验证 — 浏览器打开，检查文件拖入和控制台是否有错误**

---

### Task 5: 图片转换引擎

**Files:**
- Create: `js/converter.js`

- [ ] **Step 1: 编写 converter.js — 图片格式转换**

```javascript
// converter.js - 格式转换引擎
export async function convertFile(file, targetFormat, onProgress) {
  const category = detectCategory(file);

  if (category === 'image') return convertImage(file, targetFormat, onProgress);
  if (category === 'pdf') return convertPDFDocument(file, targetFormat, onProgress);
  if (category === 'word') return convertWord(file, targetFormat, onProgress);
  if (category === 'excel' || category === 'csv' || category === 'json') return convertSpreadsheet(file, targetFormat, onProgress);
  if (category === 'markdown' || category === 'text') return convertText(file, targetFormat, onProgress);
  if (category === 'audio') return convertAudio(file, targetFormat, onProgress);

  throw new Error('不支持的文件格式');
}

function detectCategory(file) {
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

async function convertImage(file, format, onProgress) {
  onProgress(0.1);
  const img = await loadImage(file);
  onProgress(0.3);

  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  onProgress(0.7);

  const mimeMap = {
    png: 'image/png', jpeg: 'image/jpeg', jpg: 'image/jpeg',
    webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', ico: 'image/x-icon'
  };
  const mime = mimeMap[format] || `image/${format}`;

  const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, 0.92));
  onProgress(1);
  return blob;
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = URL.createObjectURL(file);
  });
}
```

- [ ] **Step 2: 编写 SVG 转 PNG 处理**

```javascript
// 在 convertImage 中添加 SVG 处理
async function convertImage(file, format, onProgress) {
  onProgress(0.1);

  // SVG 特殊处理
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
    const canvas = document.createElement('canvas');
    canvas.width = img.width || 512;
    canvas.height = img.height || 512;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const mime = format === 'png' ? 'image/png' : `image/${format}`;
    return new Promise(resolve => canvas.toBlob(resolve, mime));
  }

  const img = await loadImage(file);
  // ... 同上
}
```

- [ ] **Step 3: 编写文档转换（PDF, Word, Excel）桩代码**

```javascript
// 以下功能需要 CDN 库，动态加载
async function ensureLib(libName) {
  if (libName === 'pdflib' && !window.PDFLib) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js');
  }
  if (libName === 'pdfjs' && !window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
  if (libName === 'mammoth' && !window.mammoth) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
  }
  if (libName === 'xlsx' && !window.XLSX) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  }
  if (libName === 'marked' && !window.marked) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/marked/9.1.6/marked.min.js');
  }
  if (libName === 'turndown' && !window.TurndownService) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/turndown/7.1.2/turndown.js');
  }
  if (libName === 'jszip' && !window.JSZip) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`加载库失败: ${src}`));
    document.head.appendChild(s);
  });
}
```

- [ ] **Step 4: 实现 PDF 转换**

```javascript
async function convertPDFDocument(file, format, onProgress) {
  await ensureLib('pdflib');
  await ensureLib('pdfjs');

  // 先加载 pdf.js
  if (!window.pdfjsLib) {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }

  onProgress(0.1);
  const arrayBuf = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: arrayBuf }).promise;
  onProgress(0.3);

  if (format === 'png' || format === 'jpeg') {
    // PDF → 图片：渲染第一页到 Canvas
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    return new Promise(resolve => canvas.toBlob(resolve, mime));
  }

  if (format === 'html' || format === 'txt') {
    // PDF → 文本
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map(it => it.str).join(' ') + '\n\n';
    }
    if (format === 'html') {
      return new Blob([`<html><body><pre>${text}</pre></body></html>`], { type: 'text/html' });
    }
    return new Blob([text], { type: 'text/plain' });
  }

  throw new Error(`PDF 不支持转换为 ${format}`);
}

// HTML/TXT → PDF
async function convertToPDF(htmlContent) {
  await ensureLib('pdflib');
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText(htmlContent.replace(/<[^>]+>/g, '').substring(0, 3000), { x: 50, y: page.getHeight() - 50, size: 11, font, color: rgb(0,0,0) });
  const bytes = await doc.save();
  return new Blob([bytes], { type: 'application/pdf' });
}
```

- [ ] **Step 5: 实现 Word 转换**

```javascript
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
  if (format === 'pdf') return convertToPDF(html);

  throw new Error(`Word 不支持转换为 ${format}`);
}
```

- [ ] **Step 6: 实现 Excel/CSV/JSON 转换**

```javascript
async function convertSpreadsheet(file, format, onProgress) {
  await ensureLib('xlsx');
  onProgress(0.2);
  const arrayBuf = await file.arrayBuffer();
  const wb = window.XLSX.read(arrayBuf, { type: 'array' });
  onProgress(0.5);

  if (format === 'csv') {
    const csv = window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
    return new Blob([csv], { type: 'text/csv' });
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
    // CSV/JSON → XLSX
    const newWb = window.XLSX.utils.book_new();
    let data;
    if (file.type.includes('csv') || file.name.endsWith('.csv')) {
      data = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
    } else {
      const text = await file.text();
      data = JSON.parse(text);
    }
    const ws = window.XLSX.utils.json_to_sheet(Array.isArray(data) ? data : [data]);
    window.XLSX.utils.book_append_sheet(newWb, ws, 'Sheet1');
    const out = window.XLSX.write(newWb, { type: 'array', bookType: 'xlsx' });
    return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  throw new Error(`不支持转换为 ${format}`);
}
```

- [ ] **Step 7: 实现文本/Markdown 转换**

```javascript
async function convertText(file, format, onProgress) {
  const text = await file.text();
  onProgress(0.5);

  if (format === 'pdf') return convertToPDF(text);
  await ensureLib('marked');
  await ensureLib('turndown');
  if (format === 'html') return new Blob([window.marked.parse(text)], { type: 'text/html' });
  if (format === 'md') {
    const td = new window.TurndownService();
    return new Blob([td.turndown(text)], { type: 'text/markdown' });
  }
  if (format === 'txt') return new Blob([text], { type: 'text/plain' });
  throw new Error(`不支持转换为 ${format}`);
}
```

- [ ] **Step 8: 验证 — 拖入图片，转换 PNG→WebP，下载查看**

---

### Task 6: 音频转换引擎

**Files:**
- Modify: `js/converter.js` — 添加音频转换函数

- [ ] **Step 1: 编写 FFmpeg.wasm 加载器**

```javascript
let ffmpeg = null;

async function loadFFmpeg() {
  if (ffmpeg) return ffmpeg;
  document.dispatchEvent(new CustomEvent('ffmpeg-loading', { detail: true }));
  const { createFFmpeg, fetchFile } = await import('https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/ffmpeg.min.js');
  ffmpeg = createFFmpeg({ log: false });
  await ffmpeg.load();
  document.dispatchEvent(new CustomEvent('ffmpeg-loading', { detail: false }));
  return ffmpeg;
}
```

- [ ] **Step 2: 编写音频转换实现**

```javascript
async function convertAudio(file, format, onProgress) {
  const ff = await loadFFmpeg();
  onProgress(0.1);

  const { fetchFile } = await import('https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/ffmpeg.min.js');
  const inputName = 'input.' + file.name.split('.').pop();
  const outputName = 'output.' + format;

  ff.FS('writeFile', inputName, await fetchFile(file));
  onProgress(0.3);

  await ff.run('-i', inputName, '-y', outputName);
  onProgress(0.8);

  const data = ff.FS('readFile', outputName);
  ff.FS('unlink', inputName);
  ff.FS('unlink', outputName);
  onProgress(1);

  const mimeMap = {
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg',
    aac: 'audio/aac', flac: 'audio/flac', m4a: 'audio/mp4'
  };
  return new Blob([data.buffer], { type: mimeMap[format] || 'audio/mpeg' });
}
```

- [ ] **Step 3: 验证 — 拖入 MP3，转 WAV，下载播放测试**

---

### Task 7: 压缩引擎

**Files:**
- Create: `js/compression.js`

- [ ] **Step 1: 编写图片压缩**

```javascript
// compression.js - 压缩引擎
import { loadImage } from './converter.js'; // 需要 export loadImage

export async function compressFile(file, opts, onProgress) {
  const category = detectCompressCategory(file);
  if (category === 'image') return compressImage(file, opts, onProgress);
  if (category === 'document') return compressDocument(file, onProgress);
  if (category === 'audio') return compressAudio(file, opts, onProgress);
  throw new Error('不支持的压缩类型');
}

function detectCompressCategory(file) {
  const t = file.type;
  const ext = file.name.split('.').pop().toLowerCase();
  if (t.startsWith('image/') || ['png','jpg','jpeg','webp','avif','bmp'].includes(ext)) return 'image';
  if (['docx','xlsx','pptx'].includes(ext)) return 'document';
  if (t.startsWith('audio/') || ['mp3','wav','ogg','aac','flac','m4a'].includes(ext)) return 'audio';
  return 'unknown';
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

  let mime = file.type;
  if (opts.lossless) {
    // PNG 用索引色优化；JPEG/WebP 用最高质量
    mime = 'image/png';
    opts.quality = 1;
  }

  const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, opts.quality));
  onProgress(1);
  return blob;
}
```

- [ ] **Step 2: 编写文档压缩（ZIP 重压缩）**

```javascript
async function compressDocument(file, onProgress) {
  await ensureScript('jszip');

  onProgress(0.1);
  const zip = await window.JSZip.loadAsync(file);
  onProgress(0.3);

  // 对所有条目用最大压缩重新打包
  const newZip = new window.JSZip();
  const entries = Object.entries(zip.files);
  let done = 0;

  for (const [name, entry] of entries) {
    if (entry.dir) continue;
    const data = await entry.async('arraybuffer');
    newZip.file(name, data, { compression: 'DEFLATE', compressionOptions: { level: 9 } });
    done++;
    onProgress(0.3 + 0.6 * (done / entries.length));
  }

  const out = await newZip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 9 } });
  onProgress(1);
  return out;
}

function ensureScript(lib) {
  // 复用 converter.js 中的 ensureLib 逻辑，或提取公共函数
}
```

- [ ] **Step 3: 编写音频压缩**

```javascript
async function compressAudio(file, opts, onProgress) {
  if (!ffmpeg) await loadFFmpeg();
  onProgress(0.1);

  const inputName = 'input.' + file.name.split('.').pop();
  const outputName = 'compressed.' + file.name.split('.').pop();
  ffmpeg.FS('writeFile', inputName, await fetchFile(file));
  onProgress(0.3);

  // 降比特率压缩
  const bitrate = Math.round(opts.quality * 320); // 32-320kbps
  await ffmpeg.run('-i', inputName, '-b:a', bitrate + 'k', '-y', outputName);
  onProgress(0.8);

  const data = ffmpeg.FS('readFile', outputName);
  ffmpeg.FS('unlink', inputName);
  ffmpeg.FS('unlink', outputName);
  onProgress(1);
  return new Blob([data.buffer], { type: file.type });
}
```

- [ ] **Step 4: 验证 — 拖入图片，压缩，对比大小**

---

### Task 8: 去水印引擎

**Files:**
- Create: `js/watermark.js`

- [ ] **Step 1: 编写图片去水印 — 选择区域 + 处理**

```javascript
// watermark.js - 去水印引擎
import { loadImage } from './converter.js';

export async function removeWatermark(file, method, onProgress) {
  const category = detectWatermarkCategory(file);
  if (category === 'image') return removeImageWatermark(file, method, onProgress);
  if (category === 'pdf') return removePDFWatermark(file, method, onProgress);
  throw new Error('不支持的去水印类型');
}

function detectWatermarkCategory(file) {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.includes('pdf') || file.name.endsWith('.pdf')) return 'pdf';
  return 'unknown';
}

async function removeImageWatermark(file, method, onProgress) {
  onProgress(0.1);
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  onProgress(0.3);

  // 让用户在图片上框选水印区域
  const rect = await selectWatermarkRegion(canvas, img);
  if (!rect) throw new Error('未选择水印区域');
  onProgress(0.5);

  if (method === 'inpaint') {
    // 简化版内容感知填充：用区域周边像素平均色填充
    await inpaintRegion(ctx, rect);
  } else if (method === 'blur') {
    // 高斯模糊选中区域（用 stackBlur 或手动模糊）
    blurRegion(ctx, rect, 15);
  } else if (method === 'crop') {
    // 裁剪去除
    return cropRegion(canvas, rect, file.type);
  }

  const blob = await new Promise(resolve => canvas.toBlob(resolve, file.type));
  onProgress(1);
  return blob;
}
```

- [ ] **Step 2: 实现水印区域选择 UI**

```javascript
function selectWatermarkRegion(canvas, img) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.style = `position:fixed;top:0;left:0;width:100%;height:100%;
      background:rgba(0,0,0,0.85);z-index:9999;display:flex;
      flex-direction:column;align-items:center;justify-content:center`;

    const maxW = window.innerWidth * 0.8;
    const maxH = window.innerHeight * 0.7;
    const scale = Math.min(maxW / img.width, maxH / img.height, 1);
    const displayW = img.width * scale;
    const displayH = img.height * scale;

    overlay.innerHTML = `
      <div style="position:relative">
        <canvas id="wm-canvas" width="${img.width}" height="${img.height}"
          style="width:${displayW}px;height:${displayH}px;border:1px solid #fff;cursor:crosshair"></canvas>
        <div id="wm-rect" style="position:absolute;border:2px dashed #f00;display:none;pointer-events:none"></div>
      </div>
      <div style="margin-top:16px;display:flex;gap:12px">
        <button id="wm-confirm" style="padding:10px 24px;background:#3b82f6;color:#fff;border:none;border-radius:8px;cursor:pointer">确认选区</button>
        <button id="wm-cancel" style="padding:10px 24px;background:#30363d;color:#fff;border:none;border-radius:8px;cursor:pointer">取消</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const wmCanvas = overlay.querySelector('#wm-canvas');
    const wmRect = overlay.querySelector('#wm-rect');
    const ctx2 = wmCanvas.getContext('2d');
    ctx2.drawImage(img, 0, 0);

    let startX, startY, dragging = false;
    const rect = {};

    wmCanvas.addEventListener('mousedown', e => {
      const r = wmCanvas.getBoundingClientRect();
      startX = (e.clientX - r.left) / scale;
      startY = (e.clientY - r.top) / scale;
      dragging = true;
    });

    wmCanvas.addEventListener('mousemove', e => {
      if (!dragging) return;
      const r = wmCanvas.getBoundingClientRect();
      rect.x = Math.min(startX, (e.clientX - r.left) / scale);
      rect.y = Math.min(startY, (e.clientY - r.top) / scale);
      rect.w = Math.abs((e.clientX - r.left) / scale - startX);
      rect.h = Math.abs((e.clientY - r.top) / scale - startY);
      wmRect.style.display = 'block';
      wmRect.style.left = rect.x * scale + 'px';
      wmRect.style.top = rect.y * scale + 'px';
      wmRect.style.width = rect.w * scale + 'px';
      wmRect.style.height = rect.h * scale + 'px';
    });

    wmCanvas.addEventListener('mouseup', () => { dragging = false; });

    overlay.querySelector('#wm-confirm').addEventListener('click', () => {
      document.body.removeChild(overlay);
      resolve(rect.w > 0 ? rect : null);
    });
    overlay.querySelector('#wm-cancel').addEventListener('click', () => {
      document.body.removeChild(overlay);
      resolve(null);
    });
  });
}
```

- [ ] **Step 3: 实现 inpaint/blur/crop**

```javascript
async function inpaintRegion(ctx, rect) {
  const imageData = ctx.getImageData(rect.x, rect.y, rect.w, rect.h);
  for (let y = 0; y < rect.h; y++) {
    for (let x = 0; x < rect.w; x++) {
      // 用块边缘像素均值做简化填充
      const idx = (y * rect.w + x) * 4;
      const edgePixels = [];
      const margin = 2;
      if (rect.x > margin) {
        const edge = ctx.getImageData(rect.x - 1, rect.y + y, 1, 1).data;
        edgePixels.push(edge);
      }
      if (rect.y > margin) {
        const edge = ctx.getImageData(rect.x + x, rect.y - 1, 1, 1).data;
        edgePixels.push(edge);
      }
      const avg = edgePixels.reduce((a, p) => [a[0]+p[0], a[1]+p[1], a[2]+p[2]], [0,0,0]);
      const n = edgePixels.length || 1;
      imageData.data[idx] = avg[0] / n;
      imageData.data[idx + 1] = avg[1] / n;
      imageData.data[idx + 2] = avg[2] / n;
      imageData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imageData, rect.x, rect.y);
}

function blurRegion(ctx, rect, radius) {
  ctx.filter = `blur(${radius}px)`;
  ctx.drawImage(ctx.canvas, rect.x, rect.y, rect.w, rect.h, rect.x, rect.y, rect.w, rect.h);
  ctx.filter = 'none';
}

function cropRegion(canvas, rect, mime) {
  const newCanvas = document.createElement('canvas');
  newCanvas.width = canvas.width - rect.w;
  newCanvas.height = canvas.height;
  const nctx = newCanvas.getContext('2d');
  // 左半部分
  nctx.drawImage(canvas, 0, 0, rect.x, canvas.height, 0, 0, rect.x, canvas.height);
  // 右半部分
  nctx.drawImage(canvas, rect.x + rect.w, 0, canvas.width - rect.x - rect.w, canvas.height,
    rect.x, 0, canvas.width - rect.x - rect.w, canvas.height);
  return new Promise(resolve => newCanvas.toBlob(resolve, mime));
}
```

- [ ] **Step 4: 编写 PDF 去水印**

```javascript
async function removePDFWatermark(file, method, onProgress) {
  await ensureLib('pdflib');
  await ensureLib('pdfjs');

  onProgress(0.1);
  // 简单策略：用 PDF-lib 移除所有注释和水印图层
  const arrayBuf = await file.arrayBuffer();
  const pdfDoc = await window.PDFLib.PDFDocument.load(arrayBuf);
  const pages = pdfDoc.getPages();

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    // 在水印常见位置覆盖白色矩形
    const { width, height } = page.getSize();
    // 页面底部常见水印
    page.drawRectangle({
      x: 0, y: 0, width, height: 60,
      color: window.PDFLib.rgb(1, 1, 1)
    });
    // 页面顶部
    page.drawRectangle({
      x: 0, y: height - 60, width, height: 60,
      color: window.PDFLib.rgb(1, 1, 1)
    });
    onProgress(0.1 + 0.8 * (i / pages.length));
  }

  const bytes = await pdfDoc.save();
  onProgress(1);
  return new Blob([bytes], { type: 'application/pdf' });
}
```

- [ ] **Step 5: 验证 — 拖入带水印图片，框选区域，查看去除效果**

---

### Task 9: PWA 注册与 Service Worker

**Files:**
- Create: `js/pwa.js`
- Modify: `sw.js` (完善)
- Modify: `index.html` (注册 SW)

- [ ] **Step 1: 编写 pwa.js — PWA 注册和安装**

```javascript
// pwa.js
export function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallButton();
  });
}

function showInstallButton() {
  const btn = document.createElement('button');
  btn.textContent = '📲 安装应用';
  btn.style = `position:fixed;bottom:24px;left:24px;padding:10px 20px;
    background:var(--accent);color:#fff;border:none;border-radius:8px;
    cursor:pointer;font-size:0.85rem;z-index:999;`;
  btn.addEventListener('click', async () => {
    const result = await deferredPrompt.prompt();
    if (result.outcome === 'accepted') btn.remove();
  });
  document.body.appendChild(btn);
}
```

- [ ] **Step 2: 完善 sw.js — 离线页面**

```javascript
// 在 sw.js 的 fetch 事件中添加离线回退
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r =>
      r || fetch(e.request).then(res => {
        if (res.ok && e.request.url.includes('unpkg.com')) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => {
        if (e.request.mode === 'navigate') {
          return caches.match('/index.html');
        }
        return new Response('离线模式', { status: 503 });
      })
    )
  );
});
```

- [ ] **Step 3: 在 index.html 中注册 SW**

```html
<script>
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
  }
</script>
```

- [ ] **Step 4: 验证 — Chrome DevTools → Application → Service Workers 确认注册成功**

---

### Task 10: 工具箱功能

**Files:**
- Modify: `js/app.js` — 添加工具箱逻辑

- [ ] **Step 1: 添加文件信息查看和批量重命名**

```javascript
// 在 app.js processFiles 的 tools 分支添加：

// 文件信息
function showFileInfo(file) {
  const info = {
    文件名: file.name,
    大小: formatSize(file.size),
    类型: file.type || '未知',
    最后修改: new Date(file.lastModified).toLocaleString()
  };
  const panel = document.getElementById('result-panel');
  panel.innerHTML = `<div class="result-item">
    <pre style="font-size:0.85rem">${Object.entries(info).map(([k,v]) => `${k}: ${v}`).join('\n')}</pre>
  </div>`;
}

// 批量重命名在 processFiles 中处理
if (state.mode === 'tools') {
  const info = {
    文件名: state.files[0].name,
    大小: formatSize(state.files[0].size),
    类型: state.files[0].type || detectFileCategory(state.files[0]),
    最后修改: new Date(state.files[0].lastModified).toLocaleString()
  };
  document.getElementById('result-panel').innerHTML = `
    <div class="result-item">
      <pre style="font-size:0.85rem;line-height:1.6">${Object.entries(info).map(([k,v]) => `${k}: ${v}`).join('\n')}</pre>
    </div>
  `;
}
```

- [ ] **Step 2: 验证 — 拖入文件，切换到工具箱，查看信息**

---

### Task 11: 集成测试与边角打磨

**Files:**
- 可能需要修改所有 JS 文件

- [ ] **Step 1: 交叉导入兼容性修复**

确保 converter.js 中 `loadImage` 被正确 export：
```javascript
export { loadImage, detectCategory, convertToPDF, ensureLib };
```

确保 compression.js 正确 import converter.js 中的函数。

- [ ] **Step 2: 处理大文件警告**

在 app.js 的 processFiles 中：
```javascript
if (file.size > 100 * 1024 * 1024) {
  showNotification('文件较大（>100MB），处理可能需要一些时间', 'info');
}
```

- [ ] **Step 3: 处理 FFmpeg 加载进度通知**

在 ui.js 中添加 FFmpeg 加载提示监听：
```javascript
window.addEventListener('ffmpeg-loading', e => {
  if (e.detail) {
    showNotification('正在加载音频处理引擎（约31MB），首次加载可能需要一点时间...');
  }
});
```

- [ ] **Step 4: 全功能手动测试**

- 图片: PNG→WebP, JPEG→PNG, 压缩前后对比
- 文档: Word→HTML, Excel→CSV, PDF→PNG
- 音频: MP3→WAV
- 去水印: 图片框选+填充/模糊/裁剪
- PWA: Chrome 安装测试

- [ ] **Step 5: 提交**

```bash
cd /c/Users/26929/Desktop/file-converter
git init
git add -A
git commit -m "feat: FileForge 全能文件转换器完整实现"
```

---

### Task 12: GitHub Pages 部署

- [ ] **Step 1: 创建 GitHub 仓库并推送**

```bash
cd /c/Users/26929/Desktop/file-converter
gh repo create file-forge --public --source=. --push
```

- [ ] **Step 2: 启用 GitHub Pages**

在仓库 Settings → Pages → Source: `main` branch, root directory → Save

- [ ] **Step 3: 验证线上访问**

访问 `https://<username>.github.io/file-forge/`，确认功能正常。
