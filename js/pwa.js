export function initPWA() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  let deferredPrompt;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    const btn = document.createElement('button');
    btn.textContent = '安装应用';
    btn.style = `position:fixed;bottom:20px;left:20px;padding:10px 18px;
      background:var(--accent);color:#fff;border:none;border-radius:8px;
      cursor:pointer;font-size:0.85rem;z-index:999;box-shadow:0 4px 12px rgba(0,0,0,0.4);`;
    btn.addEventListener('click', async () => {
      const result = await deferredPrompt.prompt();
      if (result.outcome === 'accepted') btn.remove();
    });
    document.body.appendChild(btn);
  });
}
