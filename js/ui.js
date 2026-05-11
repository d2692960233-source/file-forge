// ui.js — UI交互模块

export function initDropZone() {
  const zone = document.getElementById('drop-zone');
  const input = document.getElementById('file-input');
  if (!zone || !input) return;

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files);
    window.dispatchEvent(new CustomEvent('files-added', { detail: files }));
  });
  input.addEventListener('change', () => {
    const files = Array.from(input.files);
    window.dispatchEvent(new CustomEvent('files-added', { detail: files }));
    input.value = '';
  });
}

export function renderFileList(files) {
  const container = document.getElementById('file-list');
  if (!container) return;
  if (!files.length) { container.innerHTML = ''; return; }
  container.innerHTML = files.map((f, i) => `
    <div class="file-chip">
      <span>${getFileIcon(f.type, f.name)}</span>
      <span>${f.name}</span>
      <span style="color:var(--text-secondary)">${formatSize(f.size)}</span>
      <span class="remove" data-index="${i}">&times;</span>
    </div>
  `).join('');
  container.querySelectorAll('.remove').forEach(el => {
    el.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('file-removed', { detail: parseInt(el.dataset.index) }));
    });
  });
}

export function formatSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function getFileIcon(type, name) {
  if (type.startsWith('image/')) return '🖼';
  if (type.includes('pdf') || name.endsWith('.pdf')) return '📄';
  if (type.includes('word') || type.includes('document') || /\.docx?$/i.test(name)) return '📝';
  if (type.includes('sheet') || type.includes('excel') || /\.xlsx?$/i.test(name)) return '📊';
  if (type.includes('csv') || name.endsWith('.csv')) return '📈';
  if (type.startsWith('audio/')) return '🎵';
  if (type.startsWith('text/') || name.endsWith('.md')) return '📃';
  return '📎';
}

export function renderOperationPanel(mode, formats) {
  const panel = document.getElementById('operation-panel');
  if (!panel) return;

  if (mode === 'convert') {
    panel.innerHTML = `
      <p style="color:var(--text-secondary);font-size:0.85rem">选择目标格式：</p>
      <div class="format-grid">
        ${formats.map(f => `<button class="format-btn" data-format="${f}">${f.toUpperCase()}</button>`).join('')}
      </div>
      <button class="btn-primary" id="start-btn">开始转换</button>
    `;
    panel.querySelectorAll('.format-btn').forEach(b => {
      b.addEventListener('click', () => {
        panel.querySelectorAll('.format-btn').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
      });
    });
    panel.querySelector('.format-btn')?.classList.add('selected');

  } else if (mode === 'compress') {
    panel.innerHTML = `
      <div class="quality-row">
        <span>质量：</span>
        <span id="quality-label">85%</span>
      </div>
      <input type="range" id="quality-slider" min="10" max="100" value="85" style="width:100%;max-width:280px;margin-top:6px">
      <label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:0.85rem;color:var(--text-secondary);cursor:pointer">
        <input type="checkbox" id="lossless-check"> 无损压缩
      </label>
      <button class="btn-primary" id="start-btn">开始压缩</button>
    `;
    const slider = document.getElementById('quality-slider');
    const label = document.getElementById('quality-label');
    if (slider) slider.addEventListener('input', () => { label.textContent = slider.value + '%'; });

  } else if (mode === 'watermark') {
    panel.innerHTML = `
      <p style="color:var(--text-secondary);font-size:0.85rem">选择去水印方式：</p>
      <div class="format-grid">
        <button class="format-btn selected" data-method="inpaint">智能填充</button>
        <button class="format-btn" data-method="blur">区域模糊</button>
        <button class="format-btn" data-method="crop">裁剪去除</button>
      </div>
      <button class="btn-primary" id="start-btn">选择区域并去水印</button>
    `;
    panel.querySelectorAll('.format-btn').forEach(b => {
      b.addEventListener('click', () => {
        panel.querySelectorAll('.format-btn').forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
      });
    });

  } else if (mode === 'tools') {
    panel.innerHTML = `
      <p style="color:var(--text-secondary);font-size:0.85rem">工具箱功能：文件信息 | 格式检测 | 批量导出</p>
      <button class="btn-primary" id="start-btn">查看文件信息</button>
    `;
  }
}

export function getSelectedOption() {
  const el = document.querySelector('#operation-panel .format-btn.selected');
  return el ? (el.dataset.format || el.dataset.method) : null;
}

export function getCompressOptions() {
  const slider = document.getElementById('quality-slider');
  const lossless = document.getElementById('lossless-check');
  return {
    quality: slider ? parseInt(slider.value) / 100 : 0.85,
    lossless: lossless ? lossless.checked : false
  };
}

export function showProgress(percent) {
  let bar = document.querySelector('.progress-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'progress-bar';
    bar.innerHTML = '<div class="fill" style="width:0%"></div>';
    const rp = document.getElementById('result-panel');
    if (rp) rp.prepend(bar);
  }
  bar.querySelector('.fill').style.width = percent + '%';
  if (percent >= 100) setTimeout(() => bar?.remove(), 600);
}

export function showResult(fileName, blob, originalSize) {
  const url = URL.createObjectURL(blob);
  const panel = document.getElementById('result-panel');
  if (!panel) return;
  const div = document.createElement('div');
  div.className = 'result-item';
  const savings = originalSize
    ? ` <span style="color:var(--text-secondary)">${formatSize(originalSize)} → ${formatSize(blob.size)}</span>`
    : ` <span style="color:var(--text-secondary)">${formatSize(blob.size)}</span>`;
  div.innerHTML = `
    <span style="flex:1">✅ ${fileName}${savings}</span>
    <button class="download-btn" data-url="${url}" data-name="${fileName}">下载</button>
  `;
  panel.prepend(div);
  div.querySelector('.download-btn').addEventListener('click', function () {
    const a = document.createElement('a');
    a.href = this.dataset.url;
    a.download = this.dataset.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });
}

export function showError(msg) {
  const panel = document.getElementById('result-panel');
  if (!panel) return;
  const div = document.createElement('div');
  div.className = 'result-item';
  div.innerHTML = `<span style="color:var(--danger)">❌ ${msg}</span>`;
  panel.prepend(div);
}

export function showNotification(msg, type) {
  const n = document.createElement('div');
  n.style.cssText = `position:fixed;bottom:24px;right:24px;padding:12px 22px;border-radius:8px;
    background:${type === 'error' ? 'var(--danger)' : 'var(--surface)'};
    color:var(--text);border:1px solid var(--border);z-index:2000;font-size:0.85rem;
    box-shadow:0 8px 24px rgba(0,0,0,0.4);pointer-events:none`;
  n.textContent = msg;
  document.body.appendChild(n);
  setTimeout(() => { n.style.opacity = '0'; n.style.transition = 'opacity 0.3s'; setTimeout(() => n.remove(), 300); }, 2500);
}

export function initToolbar() {
  const tb = document.getElementById('toolbar');
  if (!tb) return;
  tb.addEventListener('click', e => {
    if (e.target.tagName !== 'BUTTON') return;
    tb.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    window.dispatchEvent(new CustomEvent('mode-changed', { detail: e.target.dataset.mode }));
  });
}
