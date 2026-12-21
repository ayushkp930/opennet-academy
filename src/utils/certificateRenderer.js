import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { buildVerifyUrl } from './certificateService.js';
import { scoreToGrade } from './progress.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHairlineCorner(ctx, cx, cy, sx, sy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 42);
  ctx.lineTo(0, 0);
  ctx.lineTo(42, 0);
  ctx.stroke();

  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(9, 9);
  ctx.lineTo(26, 9);
  ctx.stroke();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(9, 9, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Deep obsidian (#060913) + neon cyan (#22D3EE) / gold (#FBBF24) hairline certificate canvas
 * with scannable QR verification block, SHA-256 digest strip, and crisp PNG/PDF export.
 */
export async function renderCertificateCanvas(canvas, cert) {
  const W = 1600;
  const H = 1100;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const isCloud = cert.verificationSource === 'cloud';

  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 350))]);
    } catch {}
  }

  // Deep obsidian base
  ctx.fillStyle = '#060913';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient radial sheen (top-left cyan, bottom-right gold/violet)
  const g1 = ctx.createRadialGradient(W * 0.14, H * 0.14, 10, W * 0.14, H * 0.14, 540);
  g1.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.86, H * 0.86, 10, W * 0.86, H * 0.86, 520);
  g2.addColorStop(0, 'rgba(251, 191, 36, 0.11)');
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Faint geometric security grid
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 64; x < W; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 64; y < H; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();

  // Outer cyan/gold hairline frame
  const outer = ctx.createLinearGradient(42, 42, W - 42, H - 42);
  outer.addColorStop(0, '#22D3EE');
  outer.addColorStop(0.5, '#FBBF24');
  outer.addColorStop(1, '#22D3EE');
  ctx.strokeStyle = outer;
  ctx.lineWidth = 2;
  roundRect(ctx, 42, 42, W - 84, H - 84, 18);
  ctx.stroke();

  // Inner gold/slate hairline rule
  const inner = ctx.createLinearGradient(W - 60, 60, 60, H - 60);
  inner.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
  inner.addColorStop(0.5, 'rgba(34, 211, 238, 0.4)');
  inner.addColorStop(1, 'rgba(251, 191, 36, 0.55)');
  ctx.strokeStyle = inner;
  ctx.lineWidth = 1;
  roundRect(ctx, 60, 60, W - 120, H - 120, 12);
  ctx.stroke();

  drawHairlineCorner(ctx, 78, 78, 1, 1);
  drawHairlineCorner(ctx, W - 78, 78, -1, 1);
  drawHairlineCorner(ctx, 78, H - 78, 1, -1);
  drawHairlineCorner(ctx, W - 78, H - 78, -1, -1);

  // Subtle watermark
  ctx.save();
  ctx.translate(W / 2, H / 2 - 10);
  ctx.rotate(-0.18);
  ctx.font = '800 68px Inter, system-ui, sans-serif';
  ctx.fillStyle = isCloud ? 'rgba(241, 245, 249, 0.022)' : 'rgba(251, 191, 36, 0.045)';
  ctx.textAlign = 'center';
  ctx.fillText(isCloud ? 'OPENNET ACADEMY • VERIFIED' : 'LOCAL MODE • CONNECT SUPABASE', 0, 14);
  ctx.restore();

  // Header brand
  ctx.textAlign = 'center';
  ctx.font = '800 32px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F1F5F9';
  ctx.fillText('OPENNET ACADEMY', W / 2, 152);
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillStyle = '#22D3EE';
  ctx.fillText('FREE OPEN-ACCESS COMPUTER NETWORKING MASTERY', W / 2, 182);

  // Verification status pill
  const pill = isCloud ? 'VERIFIED MASTER CREDENTIAL' : 'LOCAL PREVIEW — NOT CLOUD VERIFIED';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  const pw = ctx.measureText(pill).width + 44;
  roundRect(ctx, (W - pw) / 2, 222, pw, 34, 17);
  ctx.fillStyle = isCloud ? 'rgba(52, 211, 153, 0.1)' : 'rgba(251, 191, 36, 0.1)';
  ctx.fill();
  ctx.strokeStyle = isCloud ? '#34D399' : '#FBBF24';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = isCloud ? '#34D399' : '#FBBF24';
  ctx.fillText(pill, W / 2, 244);

  // Title
  ctx.font = '800 54px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F1F5F9';
  ctx.fillText('MASTER CERTIFICATE', W / 2, 336);

  ctx.font = '400 21px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('Presented upon completing 30/30 sequential steps, quizzes (≥80%), and practical labs to', W / 2, 392);

  // Holder Name with subtle cyan-to-gold gradient
  const ng = ctx.createLinearGradient(W * 0.25, 0, W * 0.75, 0);
  ng.addColorStop(0, '#F1F5F9');
  ng.addColorStop(0.5, '#22D3EE');
  ng.addColorStop(1, '#FBBF24');
  ctx.font = '800 68px Inter, system-ui, sans-serif';
  ctx.fillStyle = ng;
  ctx.fillText((String(cert.holderName || '').trim() || 'Learner Name').slice(0, 38), W / 2, 488);

  // Hairline underline rule
  const ul = ctx.createLinearGradient(W * 0.22, 0, W * 0.78, 0);
  ul.addColorStop(0, 'transparent');
  ul.addColorStop(0.3, '#22D3EE');
  ul.addColorStop(0.7, '#FBBF24');
  ul.addColorStop(1, 'transparent');
  ctx.strokeStyle = ul;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(W * 0.22, 518); ctx.lineTo(W * 0.78, 518); ctx.stroke();

  ctx.font = '500 20px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText('Ethernet • IPv6 • QUIC/HTTP3 • eBPF/XDP • Post-Quantum TLS • Blockchain P2P • Forensics', W / 2, 576);

  // Metric tiles
  const issued = new Date(cert.issuedAt || Date.now()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const metrics = [
    ['OVERALL SCORE', `${cert.overallScore}%`],
    ['STANDING', scoreToGrade(cert.overallScore)],
    ['STEPS VERIFIED', `${cert.stepsCompleted} / 30`],
    ['ISSUED ON', issued],
  ];
  const cw = 266;
  const gap = 24;
  const sx = (W - (metrics.length * cw + (metrics.length - 1) * gap)) / 2;
  metrics.forEach(([k, v], i) => {
    const mx = sx + i * (cw + gap);
    roundRect(ctx, mx, 646, cw, 84, 12);
    ctx.fillStyle = '#0D1322';
    ctx.fill();
    ctx.strokeStyle = i === 0 ? 'rgba(34, 211, 238, 0.45)' : 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = '600 11.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(k, mx + cw / 2, 676);
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.fillStyle = i === 0 ? '#22D3EE' : '#F1F5F9';
    ctx.fillText(v, mx + cw / 2, 710);
  });

  // SHA-256 Digest Strip
  roundRect(ctx, 130, 766, W - 260, 44, 10);
  ctx.fillStyle = '#0D1322';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(`SHA-256  ${String(cert.sha256Hash || '').slice(0, 64)}`, W / 2, 793);

  // Signature left
  ctx.save();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(185, 932);
  ctx.bezierCurveTo(212, 882, 245, 896, 255, 926);
  ctx.bezierCurveTo(268, 948, 286, 902, 304, 920);
  ctx.bezierCurveTo(324, 934, 344, 896, 372, 922);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(150, 954); ctx.lineTo(420, 954); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '600 17px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#F1F5F9';
  ctx.fillText('OpenNet Board of Maintainers', 285, 980);
  ctx.font = '500 11.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('CURRICULUM VERIFICATION', 285, 1002);

  // Center cyan/gold hairline seal
  ctx.beginPath();
  ctx.arc(W / 2, 938, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#0D1322';
  ctx.fill();
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, 938, 39, 0, Math.PI * 2);
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.font = '800 14px "JetBrains Mono", monospace';
  ctx.fillStyle = '#22D3EE';
  ctx.fillText('30 / 30', W / 2, 934);
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillStyle = '#FBBF24';
  ctx.fillText('MASTER', W / 2, 953);

  // QR verification block right
  const qSize = 114;
  const qX = W - 260;
  const qY = 860;
  try {
    const qrDataUrl = await QRCode.toDataURL(buildVerifyUrl(cert.id), {
      margin: 1,
      width: 240,
      color: { dark: '#060913', light: '#F1F5F9' },
    });
    const img = await new Promise((res, rej) => {
      const el = new Image();
      el.onload = () => res(el);
      el.onerror = rej;
      el.src = qrDataUrl;
    });
    roundRect(ctx, qX - 9, qY - 9, qSize + 18, qSize + 18, 12);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.drawImage(img, qX, qY, qSize, qSize);
  } catch {
    roundRect(ctx, qX - 9, qY - 9, qSize + 18, qSize + 18, 12);
    ctx.fillStyle = '#0D1322';
    ctx.fill();
  }

  ctx.textAlign = 'right';
  ctx.font = '600 11.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('CERTIFICATE ID', qX - 24, 908);
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.fillStyle = '#22D3EE';
  ctx.fillText(cert.id, qX - 24, 936);
  ctx.font = '500 12px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('Scan QR → /#/verify/', qX - 24, 962);

  return canvas;
}

export async function downloadPNG(cert) {
  const c = document.createElement('canvas');
  await renderCertificateCanvas(c, cert);
  const a = document.createElement('a');
  a.download = `OpenNet-${cert.id}.png`;
  a.href = c.toDataURL('image/png', 1.0);
  a.click();
}

export async function downloadPDF(cert) {
  const c = document.createElement('canvas');
  await renderCertificateCanvas(c, cert);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [800, 550] });
  pdf.addImage(c.toDataURL('image/png', 1.0), 'PNG', 0, 0, 800, 550, undefined, 'FAST');
  pdf.save(`OpenNet-${cert.id}.pdf`);
}
