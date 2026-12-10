import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../motion';

const CARDS = [
  { name: 'Silver Core EPO', carrier: 'Northstar Mutual', price: 162, was: 379, color: '#9CC3F7', tag: 'Tax credit applied' },
  { name: 'Gold PPO 1000', carrier: 'Northstar Mutual', price: 307, was: 524, color: '#FF9EC7', tag: '$1,000 deductible' },
  { name: 'Bronze Basic HMO', carrier: 'Bluebird Care', price: 77, was: 293, color: '#E8C39E', tag: 'Lowest premium' },
  { name: 'Smile Plus Ortho', carrier: 'Smile Co-op', price: 54, was: 54, color: '#F7A8D8', tag: 'Braces for kids' },
  { name: '20-Year Term', carrier: 'Harbor Life', price: 18, was: 18, color: '#C9F25B', tag: '$250k cover' },
  { name: 'Medicare Supp. G', carrier: 'Juniper Health', price: 162, was: 162, color: '#FFD84D', tag: 'Any Medicare doctor' },
  { name: 'Everyday Vision', carrier: 'ClearView', price: 11, was: 11, color: '#B9A8FF', tag: '$150 frames' },
];

export interface DeckStats { top: string; price: number; dealt: number; x: number; y: number }

/**
 * "Deal the quote": a deck of plan cards. The deck fans toward the cursor, you drag the top card off and throw it
 * to deal the next plan, and scrolling spreads the whole hand out like a comparison table.
 */
export function HeroDeck({ onStats }: { onStats?: (s: DeckStats) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext('2d')!; const reduce = prefersReducedMotion();
    let W = 0, H = 0, raf = 0, t = 0, cw = 220, ch = 300;
    const order = CARDS.map((_, i) => i); // order[last] is the top card
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const drag = { on: false, ox: 0, oy: 0, x: 0, y: 0, vx: 0 };
    const fly = { i: -1, x: 0, y: 0, vx: 0, vy: 0, r: 0 };
    let dealt = 0;
    const center = () => ({ x: W < 760 ? W * 0.5 : W * 0.72, y: W < 760 ? H - ch / 2 - 70 : H * 0.52 });
    const report = () => { const top = CARDS[order[order.length - 1]]; onStats?.({ top: top.name, price: top.price, dealt, x: Math.round(mouse.x), y: Math.round(mouse.y) }); };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1); const r = cv.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cw = Math.max(150, Math.min(230, W * 0.2)); ch = cw * 1.36;
      if (!mouse.x) { const c = center(); mouse.x = mouse.tx = c.x - 120; mouse.y = mouse.ty = c.y; }
      report();
    };
    const scrollP = () => Math.min(1, Math.max(0, window.scrollY / (H * 0.7)));
    const layout = (k: number, n: number) => {
      const c = center(); const p = scrollP(); const off = k - (n - 1) / 2;
      const lean = Math.max(-1, Math.min(1, (mouse.x - c.x) / (W * 0.4)));
      const fan = 0.05 + p * 0.06 + Math.abs(lean) * 0.03;
      return { x: c.x + off * (14 + p * cw * 0.55) + lean * k * 3, y: c.y - k * 2 + Math.abs(off) * 6 * (1 + p * 2) - p * H * 0.1, r: off * fan + lean * 0.06 };
    };
    const card = (i: number, x: number, y: number, r: number, lift = 0) => {
      const c = CARDS[i];
      ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(1 + lift * 0.05, 1 + lift * 0.05);
      ctx.shadowColor = 'rgba(27,21,48,.22)'; ctx.shadowBlur = 18 + lift * 20; ctx.shadowOffsetY = 8 + lift * 10;
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#1B1530'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 18); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.roundRect(-cw / 2 + 8, -ch / 2 + 8, cw - 16, ch * 0.3, 12); ctx.fill();
      ctx.fillStyle = '#1B1530'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `500 ${Math.round(cw * 0.05)}px "Martian Mono", monospace`; ctx.fillText(c.carrier.toUpperCase(), -cw / 2 + 18, -ch / 2 + 20);
      ctx.font = `700 ${Math.round(cw * 0.085)}px Unbounded, sans-serif`; ctx.fillText(c.name, -cw / 2 + 18, -ch / 2 + 20 + cw * 0.1, cw - 36);
      ctx.font = `700 ${Math.round(cw * 0.2)}px Unbounded, sans-serif`; ctx.fillText(`$${c.price}`, -cw / 2 + 18, -ch / 2 + ch * 0.42);
      ctx.font = `500 ${Math.round(cw * 0.055)}px "DM Sans", sans-serif`; ctx.fillStyle = '#4A4560';
      ctx.fillText(c.was !== c.price ? `per month · was $${c.was}` : 'per month', -cw / 2 + 18, -ch / 2 + ch * 0.42 + cw * 0.24);
      ctx.fillStyle = '#F6F5F1'; ctx.beginPath(); ctx.roundRect(-cw / 2 + 18, ch / 2 - cw * 0.3, cw - 36, cw * 0.12, 99); ctx.fill();
      ctx.fillStyle = '#1B1530'; ctx.font = `600 ${Math.round(cw * 0.05)}px "DM Sans", sans-serif`; ctx.fillText(c.tag, -cw / 2 + 28, ch / 2 - cw * 0.3 + cw * 0.032);
      ctx.fillStyle = '#2F8F83'; ctx.beginPath(); ctx.roundRect(-cw / 2 + 18, ch / 2 - cw * 0.14, cw * 0.38, cw * 0.075, 99); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = `700 ${Math.round(cw * 0.042)}px "DM Sans", sans-serif`; ctx.fillText('CHOOSE', -cw / 2 + 28, ch / 2 - cw * 0.14 + cw * 0.018);
      ctx.restore();
    };
    const draw = () => {
      t++; ctx.clearRect(0, 0, W, H);
      mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12;
      const n = order.length;
      for (let k = 0; k < n; k++) {
        const i = order[k]; if (i === fly.i) continue;
        const L = layout(k, n); const bob = reduce ? 0 : Math.sin(t / 40 + k) * 2;
        if (k === n - 1 && drag.on) card(i, drag.x, drag.y, (drag.x - L.x) * 0.002, 1);
        else card(i, L.x, L.y + bob, L.r, k === n - 1 ? 0.4 : 0);
      }
      if (fly.i >= 0) {
        fly.x += fly.vx; fly.y += fly.vy; fly.vy += 0.6; fly.r += fly.vx * 0.004;
        card(fly.i, fly.x, fly.y, fly.r, 1);
        if (fly.y > H + ch || fly.x < -cw || fly.x > W + cw || reduce) fly.i = -1;
      }
      if (!reduce || fly.i >= 0) raf = requestAnimationFrame(draw);
    };
    const deal = (vx: number) => {
      const top = order.pop()!; order.unshift(top); dealt++;
      const L = layout(order.length - 1, order.length);
      fly.i = top; fly.x = drag.on ? drag.x : L.x; fly.y = drag.on ? drag.y : L.y; fly.vx = vx || (Math.random() > 0.5 ? 14 : -14); fly.vy = -10; fly.r = 0;
      report(); if (reduce) { cancelAnimationFrame(raf); draw(); }
    };
    const pos = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const onTop = (x: number, y: number) => { const L = layout(order.length - 1, order.length); return Math.abs(x - L.x) < cw / 2 && Math.abs(y - L.y) < ch / 2; };
    const move = (e: PointerEvent) => {
      const q = pos(e); mouse.tx = q.x; mouse.ty = q.y;
      if (drag.on) { drag.vx = q.x - drag.ox - drag.x; drag.x = q.x - drag.ox; drag.y = q.y - drag.oy; }
      cv.style.cursor = drag.on ? 'grabbing' : onTop(q.x, q.y) ? 'grab' : 'default';
      report(); if (reduce) draw();
    };
    const down = (e: PointerEvent) => {
      const q = pos(e); if (!onTop(q.x, q.y)) return;
      const L = layout(order.length - 1, order.length); drag.on = true; drag.ox = q.x - L.x; drag.oy = q.y - L.y; drag.x = L.x; drag.y = L.y; drag.vx = 0;
      cv.setPointerCapture(e.pointerId);
    };
    const up = () => {
      if (!drag.on) return;
      const L = layout(order.length - 1, order.length);
      const far = Math.hypot(drag.x - L.x, drag.y - L.y) > cw * 0.45;
      if (far || Math.abs(drag.vx) > 12) deal(drag.vx * 1.4 || (drag.x > L.x ? 14 : -14));
      else if (Math.hypot(drag.x - L.x, drag.y - L.y) < 4) deal(0); // a tap deals too
      drag.on = false; if (reduce) draw();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); deal(0); } };
    resize(); window.addEventListener('resize', resize);
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', down); window.addEventListener('pointerup', up); cv.addEventListener('keydown', key);
    const onScroll = () => { if (reduce) draw(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('pointerup', up); window.removeEventListener('scroll', onScroll); };
  }, [onStats]);
  return <canvas ref={ref} className="hero__canvas" tabIndex={0} role="img" aria-label="A deck of sample quote cards. Drag or press Enter to deal the next plan." />;
}
