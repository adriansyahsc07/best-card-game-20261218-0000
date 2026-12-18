// animations.js — rain/lightning weather canvas, floating damage numbers, screen shake.
export function startWeather(canvas, { still = false } = {}) {
  const ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const drops = Array.from({ length: 130 }, () => ({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    v: 9 + Math.random() * 9, l: 10 + Math.random() * 16,
  }));
  let flash = 0;
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (flash > 0) { ctx.fillStyle = `rgba(210,225,255,${flash})`; ctx.fillRect(0, 0, canvas.width, canvas.height); flash -= 0.03; }
    ctx.strokeStyle = 'rgba(170,205,255,.45)'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (const d of drops) {
      ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 3, d.y + d.l);
      if (!still) { d.y += d.v; d.x -= 2; if (d.y > canvas.height) { d.y = -20; d.x = Math.random() * canvas.width; } }
    }
    ctx.stroke();
    if (!still) {
      if (Math.random() < 0.004) flash = 0.22;
      requestAnimationFrame(draw);
    }
  };
  draw();
}
export function floatText(host, text, cls = '') {
  const el = document.createElement('div');
  el.className = `float-text ${cls}`; el.textContent = text;
  el.style.left = `${38 + Math.random() * 24}%`; el.style.top = `${30 + Math.random() * 25}%`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
export function shake(el) {
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}
