// app.js — 主控制器
import { initDropZone, renderFileList, renderOperationPanel, showResult, showError, showProgress, initToolbar, getSelectedOption, getCompressOptions, showNotification, formatSize } from './ui.js';
import { convertFile, detectCategory } from './converter.js';
import { compressFile } from './compression.js';
import { removeWatermark } from './watermark.js';
import { initPWA } from './pwa.js';

const state = { files: [], mode: 'convert', processing: false };

const FORMATS = {
  image: ['png', 'jpeg', 'webp', 'avif', 'bmp', 'ico'],
  pdf: ['png', 'jpeg', 'html', 'txt'],
  word: ['html', 'md', 'txt', 'pdf'],
  excel: ['csv', 'json', 'html'],
  csv: ['json', 'xlsx'],
  json: ['csv'],
  markdown: ['html', 'txt', 'pdf'],
  text: ['pdf', 'html', 'md'],
  audio: ['mp3', 'wav', 'ogg', 'aac', 'flac']
};

window.addEventListener('files-added', e => {
  state.files = [...state.files, ...e.detail];
  renderFileList(state.files);
  if (state.files.length >= 1) updatePanel();
});

window.addEventListener('file-removed', e => {
  state.files.splice(e.detail, 1);
  renderFileList(state.files);
  updatePanel();
});

window.addEventListener('mode-changed', e => {
  state.mode = e.detail;
  updatePanel();
});

function updatePanel() {
  if (!state.files.length) {
    document.getElementById('operation-panel').innerHTML = '';
    return;
  }
  const cat = detectCategory(state.files[0]);
  renderOperationPanel(state.mode, FORMATS[cat] || []);
}

document.addEventListener('click', async e => {
  if (e.target.id !== 'start-btn' || state.processing) return;
  if (!state.files.length) return showNotification('请先选择文件', 'error');

  state.processing = true;
  const btn = document.getElementById('start-btn');
  if (btn) btn.disabled = true;

  try {
    const file = state.files[0];
    let result;

    if (state.mode === 'convert') {
      const fmt = getSelectedOption();
      if (!fmt) { state.processing = false; if (btn) btn.disabled = false; return showNotification('请选择目标格式', 'error'); }
      result = await convertFile(file, fmt, p => showProgress(p * 100));
      const outName = file.name.replace(/\.[^.]+$/, '') + '.' + fmt;
      showResult(outName, result, file.size);
    } else if (state.mode === 'compress') {
      const opts = getCompressOptions();
      result = await compressFile(file, opts, p => showProgress(p * 100));
      showResult(file.name, result, file.size);
    } else if (state.mode === 'watermark') {
      const method = getSelectedOption();
      if (!method) { state.processing = false; if (btn) btn.disabled = false; return showNotification('请选择去水印方式', 'error'); }
      result = await removeWatermark(file, method, p => showProgress(p * 100));
      showResult('去水印_' + file.name, result, file.size);
    } else if (state.mode === 'tools') {
      showFileInfo(file);
    }
    showNotification('处理完成');
  } catch (err) {
    console.error(err);
    showError(err.message || '处理失败');
  } finally {
    state.processing = false;
    if (btn) btn.disabled = false;
  }
});

function showFileInfo(file) {
  const info = { '文件名': file.name, '大小': formatSize(file.size), 'MIME类型': file.type || '未知', '类别': detectCategory(file), '最后修改': new Date(file.lastModified).toLocaleString() };
  const panel = document.getElementById('result-panel');
  if (!panel) return;
  const div = document.createElement('div');
  div.className = 'result-item';
  div.innerHTML = `<pre style="font-size:0.85rem;line-height:1.7;color:var(--text-secondary)">${Object.entries(info).map(([k, v]) => `${k}:  <span style="color:var(--text)">${v}</span>`).join('\n')}</pre>`;
  panel.prepend(div);
}

window.addEventListener('ffmpeg-loading', e => {
  if (e.detail) showNotification('正在加载音频引擎（~31MB），请耐心等待...');
});

initDropZone();
initToolbar();
initPWA();
