import { useEffect, useRef } from 'react';

/**
 * Low-CPU HTML5 Canvas mesh for Home and Learn views.
 * Faint cyan (#22D3EE) & violet (#A855F7) nodes with subtle fading pulse trails.
 * Capped DPR (<= 2), pauses when tab hidden, and renders a calm static mesh fallback
 * when prefers-reduced-motion is enabled.
 */
export default function NetworkCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    let paused = false;

    const count = Math.min(46, Math.max(20, Math.floor((w * h) / 34000)));
    const distMax = 170;

    // Deterministic-ish pleasant spread for static fallback and live animation
    const nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2,
      r: 1.5 + Math.random() * 1.4,
      color: i % 2 === 0 ? '#22D3EE' : '#A855F7',
      edgeRgb: i % 2 === 0 ? '34, 211, 238' : '168, 85, 247',
    }));

    const pulses = Array.from({ length: Math.min(9, Math.floor(count / 4)) }, (_, i) => ({
      a: Math.floor(Math.random() * count),
      b: Math.floor(Math.random() * count),
      t: Math.random(),
      spd: 0.0038 + Math.random() * 0.0032,
      rgb: i % 2 === 0 ? '34, 211, 238' : '168, 85, 247',
    }));

    const drawStaticMesh = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < distMax) {
            const alpha = (1 - d / distMax) * 0.12;
            ctx.strokeStyle = `rgba(${a.edgeRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const n of nodes) {
        ctx.fillStyle = n.color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.08;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (prefersReduced) drawStaticMesh();
    };

    resize();

    if (prefersReduced) {
      window.addEventListener('resize', resize, { passive: true });
      return () => window.removeEventListener('resize', resize);
    }

    const pickNextNeighbor = (fromIdx) => {
      const nbrs = [];
      for (let j = 0; j < nodes.length; j += 1) {
        if (
          j !== fromIdx &&
          Math.hypot(nodes[fromIdx].x - nodes[j].x, nodes[fromIdx].y - nodes[j].y) < distMax
        ) {
          nbrs.push(j);
        }
      }
      return nbrs.length ? nbrs[Math.floor(Math.random() * nbrs.length)] : Math.floor(Math.random() * count);
    };

    const onVis = () => {
      paused = document.hidden;
      if (!paused) raf = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVis);

    const draw = () => {
      if (paused) return;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
      }

      // Faint cyan/violet mesh connections
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < distMax) {
            const alpha = (1 - d / distMax) * 0.125;
            ctx.strokeStyle = `rgba(${a.edgeRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Traveling pulses with subtle fading gradient trails
      for (const p of pulses) {
        const a = nodes[p.a];
        const b = nodes[p.b];
        if (p.a === p.b || Math.hypot(a.x - b.x, a.y - b.y) > distMax * 1.35) {
          p.a = Math.floor(Math.random() * count);
          p.b = pickNextNeighbor(p.a);
          p.t = 0;
          continue;
        }
        p.t += p.spd;
        if (p.t >= 1) {
          p.a = p.b;
          p.b = pickNextNeighbor(p.a);
          p.t = 0;
          continue;
        }

        const headX = a.x + (b.x - a.x) * p.t;
        const headY = a.y + (b.y - a.y) * p.t;
        const tailT = Math.max(0, p.t - 0.24);
        const tailX = a.x + (b.x - a.x) * tailT;
        const tailY = a.y + (b.y - a.y) * tailT;

        const trail = ctx.createLinearGradient(tailX, tailY, headX, headY);
        trail.addColorStop(0, `rgba(${p.rgb}, 0)`);
        trail.addColorStop(1, `rgba(${p.rgb}, 0.72)`);
        ctx.strokeStyle = trail;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(headX, headY);
        ctx.stroke();

        ctx.fillStyle = `rgba(${p.rgb}, 0.9)`;
        ctx.beginPath();
        ctx.arc(headX, headY, 2.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${p.rgb}, 0.2)`;
        ctx.beginPath();
        ctx.arc(headX, headY, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faint glowing nodes
      for (const n of nodes) {
        ctx.fillStyle = n.color;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 opacity-80" />;
}
