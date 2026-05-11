// watermark.js — 去水印引擎
import { loadImage, detectCategory, ensureLib } from './converter.js';

export async function removeWatermark(file, method, onProgress) {
  const category = detectCategory(file);
  if (category === 'image') return removeImageWatermark(file, method, onProgress);
  if (category === 'pdf') return removePDFWatermark(file, onProgress);
  throw new Error('不支持的去水印类型');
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

  const rect = await selectRegion(canvas, img);
  if (!rect) throw new Error('未选择水印区域');
  onProgress(0.5);

  if (method === 'inpaint') {
    inpaint(ctx, rect);
  } else if (method === 'blur') {
    blurRegion(ctx, rect, 12);
  } else if (method === 'crop') {
    return cropRegion(canvas, rect, file.type);
  }

  const blob = await new Promise(resolve => canvas.toBlob(resolve, file.type));
  onProgress(1);
  return blob;
}

// === 区域选择 UI ===

function selectRegion(canvas, img) {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100%;
      background:rgba(0,0,0,0.85);z-index:9999;display:flex;
      flex-direction:column;align-items:center;justify-content:center`;

    const maxW = window.innerWidth * 0.85;
    const maxH = window.innerHeight * 0.6;
    const scale = Math.min(maxW / img.width, maxH / img.height, 1);
    const dw = img.width * scale;
    const dh = img.height * scale;

    overlay.innerHTML = `
      <p style="color:#fff;margin-bottom:12px;font-size:0.9rem">拖拽鼠标框选水印区域</p>
      <div style="position:relative">
        <canvas id="wm-canvas" width="${img.width}" height="${img.height}"
          style="width:${dw}px;height:${dh}px;border:1px solid rgba(255,255,255,0.3);cursor:crosshair"></canvas>
        <div id="wm-rect" style="position:absolute;border:2px dashed #f85149;display:none;pointer-events:none"></div>
      </div>
      <div style="margin-top:16px;display:flex;gap:12px">
        <button id="wm-confirm" style="padding:10px 24px;background:#3b82f6;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:0.9rem;font-family:inherit">确认选区</button>
        <button id="wm-cancel" style="padding:10px 24px;background:#30363d;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:0.9rem;font-family:inherit">取消</button>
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
      const cx = (e.clientX - r.left) / scale;
      const cy = (e.clientY - r.top) / scale;
      rect.x = Math.min(startX, cx);
      rect.y = Math.min(startY, cy);
      rect.w = Math.abs(cx - startX);
      rect.h = Math.abs(cy - startY);
      wmRect.style.display = 'block';
      wmRect.style.left = rect.x * scale + 'px';
      wmRect.style.top = rect.y * scale + 'px';
      wmRect.style.width = rect.w * scale + 'px';
      wmRect.style.height = rect.h * scale + 'px';
    });
    wmCanvas.addEventListener('mouseup', () => { dragging = false; });

    overlay.querySelector('#wm-confirm').addEventListener('click', () => {
      document.body.removeChild(overlay);
      resolve(rect.w > 2 ? rect : null);
    });
    overlay.querySelector('#wm-cancel').addEventListener('click', () => {
      document.body.removeChild(overlay);
      resolve(null);
    });
  });
}

// === 智能填充 ===

function inpaint(ctx, rect) {
  const imageData = ctx.getImageData(Math.floor(rect.x), Math.floor(rect.y), Math.ceil(rect.w), Math.ceil(rect.h));
  const w = imageData.width;
  const h = imageData.height;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      let r = 0, g = 0, b = 0, count = 0;
      // 采样上下左右边界外的像素
      if (rect.y > 1) {
        const edge = ctx.getImageData(Math.floor(rect.x) + x, Math.floor(rect.y) - 1, 1, 1).data;
        r += edge[0]; g += edge[1]; b += edge[2]; count++;
      }
      if (rect.y + h < ctx.canvas.height - 1) {
        const edge = ctx.getImageData(Math.floor(rect.x) + x, Math.floor(rect.y) + h, 1, 1).data;
        r += edge[0]; g += edge[1]; b += edge[2]; count++;
      }
      if (rect.x > 1) {
        const edge = ctx.getImageData(Math.floor(rect.x) - 1, Math.floor(rect.y) + y, 1, 1).data;
        r += edge[0]; g += edge[1]; b += edge[2]; count++;
      }
      if (rect.x + w < ctx.canvas.width - 1) {
        const edge = ctx.getImageData(Math.floor(rect.x) + w, Math.floor(rect.y) + y, 1, 1).data;
        r += edge[0]; g += edge[1]; b += edge[2]; count++;
      }
      if (count > 0) {
        imageData.data[idx] = r / count;
        imageData.data[idx + 1] = g / count;
        imageData.data[idx + 2] = b / count;
      }
      imageData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imageData, Math.floor(rect.x), Math.floor(rect.y));
}

// === 模糊区域 ===

function blurRegion(ctx, rect, radius) {
  ctx.filter = `blur(${radius}px)`;
  ctx.drawImage(ctx.canvas, rect.x, rect.y, rect.w, rect.h, rect.x, rect.y, rect.w, rect.h);
  ctx.filter = 'none';
}

// === 裁剪 ===

function cropRegion(canvas, rect, mime) {
  const nc = document.createElement('canvas');
  nc.width = canvas.width - rect.w;
  nc.height = canvas.height;
  const nctx = nc.getContext('2d');
  nctx.drawImage(canvas, 0, 0, rect.x, canvas.height, 0, 0, rect.x, canvas.height);
  nctx.drawImage(canvas, rect.x + rect.w, 0, canvas.width - rect.x - rect.w, canvas.height,
    rect.x, 0, canvas.width - rect.x - rect.w, canvas.height);
  return new Promise(resolve => nc.toBlob(resolve, mime));
}

// === PDF 去水印 ===

async function removePDFWatermark(file, onProgress) {
  await ensureLib('pdflib');
  onProgress(0.1);
  const arrayBuf = await file.arrayBuffer();
  const { PDFDocument, rgb } = window.PDFLib;
  const pdfDoc = await PDFDocument.load(arrayBuf);
  const pages = pdfDoc.getPages();
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const { width, height } = page.getSize();
    page.drawRectangle({ x: 0, y: 0, width, height: 60, color: rgb(1, 1, 1) });
    page.drawRectangle({ x: 0, y: height - 60, width, height: 60, color: rgb(1, 1, 1) });
    onProgress(0.1 + 0.8 * ((i + 1) / pages.length));
  }
  const bytes = await pdfDoc.save();
  onProgress(1);
  return new Blob([bytes], { type: 'application/pdf' });
}
