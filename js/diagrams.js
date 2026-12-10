/**
 * Interactive High-DPI Canvas Diagrams with Animated Hover Crosshair & Value Tooltips
 * Slides 2, 3, 5, 7, 9, 11
 */
(function () {
  const hoverStates = new Map();

  function getHoverState(id) {
    if (!hoverStates.has(id)) {
      hoverStates.set(id, {
        inside: false,
        targetX: 0,
        targetY: 0,
        smoothX: 0,
        smoothY: 0,
        alpha: 0,
        rafId: null
      });
    }
    return hoverStates.get(id);
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(rect.width * dpr);
    const targetH = Math.floor(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  function drawAxes(ctx, x0, y0, w, h, labelX, labelY) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + w, y0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x0, y0 - h / 2);
    ctx.lineTo(x0, y0 + h / 2);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    if (labelX) ctx.fillText(labelX, x0 + w - 26, y0 - 6);
    if (labelY) ctx.fillText(labelY, x0 + 6, y0 - h / 2 + 12);
    ctx.restore();
  }

  function drawPulseDot(ctx, x, y, color, alpha, timeSec) {
    if (alpha <= 0.02) return;
    const pulse = 1 + 0.25 * Math.sin(timeSec * 6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 9 * pulse, 0, Math.PI * 2);
    ctx.globalAlpha = alpha * 0.24;
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#030712';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawTooltipBox(ctx, w, h, anchorX, anchorY, lines, alpha) {
    if (alpha <= 0.02 || !lines.length) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 11px "JetBrains Mono", monospace';

    let maxLineW = 0;
    lines.forEach((l) => {
      const m = ctx.measureText(l.text).width;
      if (m > maxLineW) maxLineW = m;
    });

    const padX = 10;
    const padY = 8;
    const lineH = 16;
    const boxW = maxLineW + padX * 2 + 10;
    const boxH = lines.length * lineH + padY * 2 - 2;

    let bx = anchorX + 14;
    if (bx + boxW > w - 8) bx = anchorX - boxW - 14;
    bx = Math.max(8, Math.min(w - boxW - 8, bx));

    let by = anchorY - boxH / 2;
    by = Math.max(8, Math.min(h - boxH - 8, by));

    ctx.fillStyle = 'rgba(3, 7, 18, 0.92)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(bx, by, boxW, boxH, 8);
    } else {
      ctx.rect(bx, by, boxW, boxH);
    }
    ctx.fill();
    ctx.stroke();

    lines.forEach((l, idx) => {
      const ty = by + padY + idx * lineH + 10;
      if (l.color) {
        ctx.fillStyle = l.color;
        ctx.beginPath();
        ctx.arc(bx + padX + 3, ty - 3.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(l.text, bx + padX + 11, ty);
      } else {
        ctx.fillStyle = '#fde047';
        ctx.fillText(l.text, bx + padX, ty);
      }
    });
    ctx.restore();
  }

  function drawCrosshairLine(ctx, x, yStart, yEnd, alpha) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = alpha * 0.65;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, yStart);
    ctx.lineTo(x, yEnd);
    ctx.stroke();
    ctx.restore();
  }

  /* ========================================================================
     1. Block 1 Signals: x(t), x[n] & |X(f)|
     ======================================================================== */
  function drawBlock1Signals(st, timeSec) {
    const setup = setupCanvas(document.getElementById('canvasBlock1Signals'));
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    const padX = 28;
    const plotW = w - padX * 2;
    const topY = h * 0.28;
    const amp = h * 0.16;

    drawAxes(ctx, padX, topY, plotW, h * 0.4, 't', 'x(t)');

    const signal = (u) =>
      0.65 * Math.sin(2 * Math.PI * 2.1 * u) +
      0.35 * Math.cos(2 * Math.PI * 4.3 * u + 0.5);

    ctx.beginPath();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.2;
    for (let i = 0; i <= 260; i++) {
      const u = i / 260;
      const px = padX + u * plotW;
      const py = topY - signal(u) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const N = 16;
    for (let n = 0; n <= N; n++) {
      const u = n / N;
      const px = padX + u * plotW;
      const val = signal(u);
      const py = topY - val * amp;

      ctx.strokeStyle = 'rgba(16, 185, 129, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, topY);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const botY = h * 0.84;
    const specH = h * 0.25;
    const midX = padX + plotW / 2;
    const bwPx = plotW * 0.22;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, botY);
    ctx.lineTo(padX + plotW, botY);
    ctx.moveTo(midX, botY + 8);
    ctx.lineTo(midX, botY - specH - 12);
    ctx.stroke();

    ctx.fillStyle = 'rgba(129, 140, 248, 0.28)';
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(midX - bwPx, botY);
    ctx.quadraticCurveTo(midX - bwPx * 0.4, botY - specH * 0.9, midX, botY - specH);
    ctx.quadraticCurveTo(midX + bwPx * 0.4, botY - specH * 0.9, midX + bwPx, botY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('-fmax', midX - bwPx, botY + 15);
    ctx.fillText('0', midX, botY + 15);
    ctx.fillText('+fmax', midX + bwPx, botY + 15);
    ctx.textAlign = 'left';
    ctx.fillText('|X(f)|', midX + 8, botY - specH - 4);
    ctx.fillText('f', padX + plotW - 12, botY - 6);

    if (st.alpha > 0.02) {
      const clampedX = Math.max(padX, Math.min(padX + plotW, st.smoothX));
      if (st.smoothY < h * 0.54) {
        const u = (clampedX - padX) / plotW;
        const val = signal(u);
        const py = topY - val * amp;
        const nearN = Math.round(u * N);
        const nearVal = signal(nearN / N);
        const nearX = padX + (nearN / N) * plotW;
        const nearY = topY - nearVal * amp;

        drawCrosshairLine(ctx, clampedX, topY - amp * 1.15, topY + amp * 1.15, st.alpha);
        drawPulseDot(ctx, clampedX, py, '#22d3ee', st.alpha, timeSec);
        drawPulseDot(ctx, nearX, nearY, '#10b981', st.alpha * 0.9, timeSec);
        drawTooltipBox(
          ctx, w, h, clampedX, py,
          [
            { text: `t = ${(u * 1.0).toFixed(3)} s` },
            { color: '#22d3ee', text: `x(t) = ${val.toFixed(3)}` },
            { color: '#10b981', text: `x[${nearN}] = ${nearVal.toFixed(3)}` }
          ],
          st.alpha
        );
      } else {
        const fNorm = (clampedX - midX) / bwPx; // in units of B
        const mag = Math.abs(fNorm) <= 1 ? Math.pow(1 - Math.abs(fNorm), 1.35) : 0;
        const py = botY - mag * specH;
        drawCrosshairLine(ctx, clampedX, botY - specH - 8, botY + 4, st.alpha);
        drawPulseDot(ctx, clampedX, py, '#818cf8', st.alpha, timeSec);
        drawTooltipBox(
          ctx, w, h, clampedX, py,
          [
            { text: `f = ${fNorm.toFixed(2)}·fmax` },
            { color: '#818cf8', text: `|X(f)| = ${mag.toFixed(3)}` },
            { color: mag > 0 ? '#10b981' : '#94a3b8', text: mag > 0 ? 'Dentro de [-fmax, +fmax]' : 'Espectro nulo (0)' }
          ],
          st.alpha
        );
      }
    }
  }

  /* ========================================================================
     2. Block 1 Dirac Train
     ======================================================================== */
  function drawBlock1Dirac(st, timeSec) {
    const setup = setupCanvas(document.getElementById('canvasBlock1Dirac'));
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    const padX = 28;
    const plotW = w - padX * 2;
    const rows = [h * 0.2, h * 0.52, h * 0.84];
    const amp = h * 0.11;
    const signal = (u) => 0.72 * Math.sin(2 * Math.PI * 1.8 * u + 0.4) + 0.25 * Math.cos(2 * Math.PI * 3.6 * u);

    drawAxes(ctx, padX, rows[0], plotW, amp * 2, 't', 'x(t)');
    ctx.beginPath();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    for (let i = 0; i <= 240; i++) {
      const u = i / 240;
      const px = padX + u * plotW;
      const py = rows[0] - signal(u) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    drawAxes(ctx, padX, rows[1], plotW, amp * 2, 't', 's(t)');
    const N = 14;
    for (let n = 0; n <= N; n++) {
      const px = padX + (n / N) * plotW;
      const top = rows[1] - amp * 0.95;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px, rows[1]);
      ctx.lineTo(px, top);
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(px, top - 4);
      ctx.lineTo(px - 3.5, top + 3);
      ctx.lineTo(px + 3.5, top + 3);
      ctx.closePath();
      ctx.fill();
    }

    drawAxes(ctx, padX, rows[2], plotW, amp * 2, 't', 'xs(t)');
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i <= 240; i++) {
      const u = i / 240;
      const px = padX + u * plotW;
      const py = rows[2] - signal(u) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    for (let n = 0; n <= N; n++) {
      const u = n / N;
      const px = padX + u * plotW;
      const val = signal(u);
      const py = rows[2] - val * amp;

      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, rows[2]);
      ctx.lineTo(px, py);
      ctx.stroke();

      const dir = val >= 0 ? -1 : 1;
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(px, py + dir * 4);
      ctx.lineTo(px - 3.5, py - dir * 3);
      ctx.lineTo(px + 3.5, py - dir * 3);
      ctx.closePath();
      ctx.fill();
    }

    if (st.alpha > 0.02) {
      const cx = Math.max(padX, Math.min(padX + plotW, st.smoothX));
      const u = (cx - padX) / plotW;
      const val = signal(u);
      const nearN = Math.round(u * N);
      const nearU = nearN / N;
      const nearX = padX + nearU * plotW;
      const nearVal = signal(nearU);

      drawCrosshairLine(ctx, cx, rows[0] - amp * 1.15, rows[2] + amp * 1.15, st.alpha);
      drawPulseDot(ctx, cx, rows[0] - val * amp, '#38bdf8', st.alpha, timeSec);
      drawPulseDot(ctx, nearX, rows[1] - amp * 0.95, '#f59e0b', st.alpha, timeSec);
      drawPulseDot(ctx, nearX, rows[2] - nearVal * amp, '#10b981', st.alpha, timeSec);

      drawTooltipBox(
        ctx, w, h, cx, st.smoothY,
        [
          { text: `t = ${u.toFixed(3)} s | n = ${nearN}` },
          { color: '#38bdf8', text: `x(t) = ${val.toFixed(3)}` },
          { color: '#f59e0b', text: `Impulso δ(t - ${nearN}Ts)` },
          { color: '#10b981', text: `Peso x[${nearN}] = ${nearVal.toFixed(3)}` }
        ],
        st.alpha
      );
    }
  }

  /* ========================================================================
     2b. Block 2 Theorem Justification: fs > 2*fmax vs fs < 2*fmax
     ======================================================================== */
  function drawBlock2Theorem(st, timeSec) {
    const setup = setupCanvas(document.getElementById('canvasBlock2Theorem'));
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    const padX = 22;
    const plotW = w - padX * 2;
    const midX = padX + plotW / 2;
    const fmaxPx = plotW * 0.13;
    const specH = h * 0.22;

    const triVal = (x, cx) => {
      const d = Math.abs(x - cx) / fmaxPx;
      return d <= 1 ? 1 - d : 0;
    };

    const drawPanel = (baseY, fsFactor, title, isValid) => {
      const fsPx = fmaxPx * fsFactor;
      const nyqPx = fsPx * 0.5;

      // Nyquist interval [-fs/2, +fs/2]
      ctx.fillStyle = isValid ? 'rgba(16, 185, 129, 0.09)' : 'rgba(244, 63, 94, 0.1)';
      ctx.fillRect(midX - nyqPx, baseY - specH - 12, nyqPx * 2, specH + 12);

      // Guard margin when valid: [+fmax, fs - fmax]
      if (isValid) {
        const gL = midX + fmaxPx;
        const gR = midX + fsPx - fmaxPx;
        if (gR > gL) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
          ctx.fillRect(gL, baseY - specH * 0.55, gR - gL, specH * 0.55);
          ctx.fillStyle = '#6ee7b7';
          ctx.font = '600 9.5px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('Margen > 0', (gL + gR) / 2, baseY - specH * 0.62);
        }
      }

      // Axes
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, baseY);
      ctx.lineTo(padX + plotW, baseY);
      ctx.moveTo(midX, baseY + 6);
      ctx.lineTo(midX, baseY - specH - 18);
      ctx.stroke();

      // Dashed Nyquist boundary lines +-fs/2
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(midX - nyqPx, baseY - specH - 12);
      ctx.lineTo(midX - nyqPx, baseY);
      ctx.moveTo(midX + nyqPx, baseY - specH - 12);
      ctx.lineTo(midX + nyqPx, baseY);
      ctx.stroke();
      ctx.restore();

      // Replicas at -fs and +fs
      [-1, 1].forEach((k) => {
        const cx = midX + k * fsPx;
        ctx.fillStyle = isValid ? 'rgba(129, 140, 248, 0.25)' : 'rgba(244, 63, 94, 0.24)';
        ctx.strokeStyle = isValid ? '#818cf8' : '#f43f5e';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - fmaxPx, baseY);
        ctx.lineTo(cx, baseY - specH);
        ctx.lineTo(cx + fmaxPx, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(k > 0 ? '+fs' : '-fs', cx, baseY + 14);
      });

      // Original spectrum [-fmax, +fmax]
      ctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(midX - fmaxPx, baseY);
      ctx.lineTo(midX, baseY - specH);
      ctx.lineTo(midX + fmaxPx, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Labels
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(title, padX + 4, baseY - specH - 22);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#22d3ee';
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.fillText('-fmax', midX - fmaxPx, baseY + 14);
      ctx.fillText('+fmax', midX + fmaxPx, baseY + 14);
      ctx.fillStyle = '#fde047';
      ctx.fillText('+fs/2', midX + nyqPx, baseY - specH - 14);
      ctx.fillText('-fs/2', midX - nyqPx, baseY - specH - 14);
      if (isValid) {
        ctx.fillStyle = '#c7d2fe';
        ctx.fillText('fs-fmax', midX + fsPx - fmaxPx, baseY + 25);
      }
      ctx.textAlign = 'left';
    };

    const yTop = h * 0.38;
    const yBot = h * 0.86;
    drawPanel(yTop, 2.7, '1) Condición cumplida: fs > 2·fmax  (fs - fmax > fmax)', true);
    drawPanel(yBot, 1.5, '2) Condición violada: fs < 2·fmax  (fs - fmax < fmax -> Solapamiento)', false);

    if (st.alpha > 0.02) {
      const cx = Math.max(padX, Math.min(padX + plotW, st.smoothX));
      const fRatio = (cx - midX) / fmaxPx;

      const evalRow = (fsFactor) => {
        const fsPx = fmaxPx * fsFactor;
        const base = triVal(cx, midX);
        const rep = Math.max(triVal(cx, midX - fsPx), triVal(cx, midX + fsPx));
        return { base, rep, total: Math.min(1.4, base + rep) };
      };

      const topVals = evalRow(2.7);
      const botVals = evalRow(1.5);
      const overlap = botVals.base > 0 && botVals.rep > 0;

      drawCrosshairLine(ctx, cx, yTop - specH - 14, yBot + 4, st.alpha);
      drawPulseDot(ctx, cx, yTop - topVals.total * specH, '#22d3ee', st.alpha, timeSec);
      drawPulseDot(ctx, cx, yBot - botVals.total * specH, overlap ? '#f43f5e' : '#818cf8', st.alpha, timeSec);

      drawTooltipBox(
        ctx, w, h, cx, st.smoothY,
        [
          { text: `f = ${fRatio.toFixed(2)}·fmax` },
          { color: '#22d3ee', text: `fs > 2fmax: |Xs| = ${topVals.total.toFixed(2)}` },
          { color: overlap ? '#f43f5e' : '#818cf8', text: `fs < 2fmax: |Xs| = ${botVals.total.toFixed(2)}` },
          ...(overlap ? [{ color: '#f43f5e', text: '⚠ Cruce por debajo de fmax' }] : [])
        ],
        st.alpha
      );
    }
  }

  /* ========================================================================
     3. Block 2 Nyquist Comparison
     ======================================================================== */
  function drawBlock2Nyquist(st, timeSec) {
    const setup = setupCanvas(document.getElementById('canvasBlock2Nyquist'));
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    const padX = 28;
    const plotW = w - padX * 2;
    const yTop = h * 0.28;
    const yBot = h * 0.76;
    const amp = h * 0.14;
    const cycles = 3;

    drawAxes(ctx, padX, yTop, plotW, amp * 2.1, 't', 'fs = 5·f0 (Óptimo)');
    ctx.beginPath();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 260; i++) {
      const u = i / 260;
      const px = padX + u * plotW;
      const py = yTop - Math.sin(2 * Math.PI * cycles * u) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const samplesSafe = cycles * 5;
    for (let n = 0; n <= samplesSafe; n++) {
      const u = n / samplesSafe;
      const px = padX + u * plotW;
      const py = yTop - Math.sin(2 * Math.PI * cycles * u) * amp;
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, yTop);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    drawAxes(ctx, padX, yBot, plotW, amp * 2.1, 't', 'fs = 2·f0 (Cruce por cero)');
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i <= 260; i++) {
      const u = i / 260;
      const px = padX + u * plotW;
      const py = yBot - Math.sin(2 * Math.PI * cycles * u) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const samplesCrit = cycles * 2;
    for (let n = 0; n <= samplesCrit; n++) {
      const u = n / samplesCrit;
      const px = padX + u * plotW;
      const py = yBot - Math.sin(2 * Math.PI * cycles * u) * amp;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(px, py, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (st.alpha > 0.02) {
      const cx = Math.max(padX, Math.min(padX + plotW, st.smoothX));
      const u = (cx - padX) / plotW;
      const val = Math.sin(2 * Math.PI * cycles * u);
      const nSafe = Math.round(u * samplesSafe);
      const nCrit = Math.round(u * samplesCrit);
      const valSafe = Math.sin(2 * Math.PI * cycles * (nSafe / samplesSafe));
      const valCrit = Math.sin(2 * Math.PI * cycles * (nCrit / samplesCrit));

      drawCrosshairLine(ctx, cx, yTop - amp * 1.1, yBot + amp * 1.1, st.alpha);
      drawPulseDot(ctx, cx, yTop - val * amp, '#22d3ee', st.alpha, timeSec);
      drawPulseDot(ctx, padX + (nCrit / samplesCrit) * plotW, yBot - valCrit * amp, '#f59e0b', st.alpha, timeSec);

      drawTooltipBox(
        ctx, w, h, cx, st.smoothY,
        [
          { text: `Fase = ${(u * cycles).toFixed(2)} ciclos` },
          { color: '#22d3ee', text: `x(t) = ${val.toFixed(3)}` },
          { color: '#10b981', text: `Muestra 5·f0 [${nSafe}] = ${valSafe.toFixed(3)}` },
          { color: '#f59e0b', text: `Muestra 2·f0 [${nCrit}] = ${valCrit.toFixed(3)}` }
        ],
        st.alpha
      );
    }
  }

  /* ========================================================================
     4. Block 3 Spectral Overlap
     ======================================================================== */
  function drawBlock3Spectrum(st, timeSec) {
    const setup = setupCanvas(document.getElementById('canvasBlock3Spectrum'));
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    const padX = 24;
    const plotW = w - padX * 2;
    const midX = padX + plotW / 2;
    const bwPx = plotW * 0.11;
    const specH = h * 0.23;

    const triVal = (x, cx) => {
      const d = Math.abs(x - cx) / bwPx;
      return d <= 1 ? 1 - d : 0;
    };

    const drawSpecRow = (baseY, fsPx, title, hasAlias) => {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, baseY);
      ctx.lineTo(padX + plotW, baseY);
      ctx.moveTo(midX, baseY + 6);
      ctx.lineTo(midX, baseY - specH - 18);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(title, padX + 4, baseY - specH - 12);

      [-2, -1, 1, 2].forEach((k) => {
        const cx = midX + k * fsPx;
        ctx.fillStyle = hasAlias ? 'rgba(244, 63, 94, 0.22)' : 'rgba(129, 140, 248, 0.25)';
        ctx.strokeStyle = hasAlias ? '#f43f5e' : '#818cf8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - bwPx, baseY);
        ctx.lineTo(cx, baseY - specH);
        ctx.lineTo(cx + bwPx, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${k > 0 ? '+' : ''}${k === 1 || k === -1 ? (k === 1 ? 'fs' : '-fs') : k + 'fs'}`, cx, baseY + 14);
      });

      ctx.fillStyle = 'rgba(34, 211, 238, 0.32)';
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(midX - bwPx, baseY);
      ctx.lineTo(midX, baseY - specH);
      ctx.lineTo(midX + bwPx, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.fillText('0', midX, baseY + 14);
      ctx.textAlign = 'left';
    };

    const y1 = h * 0.38;
    const y2 = h * 0.86;
    const fsClean = plotW * 0.28;
    const fsAlias = plotW * 0.16;

    drawSpecRow(y1, fsClean, '1) Sin Aliasing: fs > 2·fmax (Réplicas separadas)', false);
    drawSpecRow(y2, fsAlias, '2) Con Aliasing: fs < 2·fmax (Solapamiento espectral)', true);

    if (st.alpha > 0.02) {
      const cx = Math.max(padX, Math.min(padX + plotW, st.smoothX));
      const fRatio = (cx - midX) / bwPx;

      let cleanVal = 0;
      [-2, -1, 0, 1, 2].forEach((k) => {
        cleanVal = Math.max(cleanVal, triVal(cx, midX + k * fsClean));
      });

      let baseAlias = triVal(cx, midX);
      let repAlias = 0;
      [-2, -1, 1, 2].forEach((k) => {
        repAlias = Math.max(repAlias, triVal(cx, midX + k * fsAlias));
      });
      const overlap = baseAlias > 0 && repAlias > 0;
      const sumAlias = Math.min(1.4, baseAlias + repAlias);

      drawCrosshairLine(ctx, cx, y1 - specH - 8, y2 + 4, st.alpha);
      drawPulseDot(ctx, cx, y1 - cleanVal * specH, '#22d3ee', st.alpha, timeSec);
      drawPulseDot(ctx, cx, y2 - sumAlias * specH, overlap ? '#f43f5e' : '#818cf8', st.alpha, timeSec);

      drawTooltipBox(
        ctx, w, h, cx, st.smoothY,
        [
          { text: `f = ${fRatio.toFixed(2)}·fmax` },
          { color: '#22d3ee', text: `Sin aliasing: |Xs| = ${cleanVal.toFixed(2)}` },
          { color: overlap ? '#f43f5e' : '#818cf8', text: `Con aliasing: |Xs| = ${sumAlias.toFixed(2)}` },
          ...(overlap ? [{ color: '#f43f5e', text: '⚠ Zona de Solapamiento' }] : [])
        ],
        st.alpha
      );
    }
  }

  /* ========================================================================
     5. Block 4 Sinc Superposition
     ======================================================================== */
  function drawBlock4Sinc(st, timeSec) {
    const setup = setupCanvas(document.getElementById('canvasBlock4Sinc'));
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    const padX = 28;
    const plotW = w - padX * 2;
    const midY = h * 0.54;
    const amp = h * 0.29;

    drawAxes(ctx, padX, midY, plotW, h * 0.72, 't', 'x(t)');

    const sinc = (u) => (Math.abs(u) < 1e-6 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));
    const sig = (u) => 0.7 * Math.cos(2 * Math.PI * 1.4 * u) + 0.3 * Math.sin(2 * Math.PI * 2.5 * u);

    const N = 8;
    const samples = [];
    for (let n = 1; n < N; n++) {
      const u = n / N;
      samples.push({ n, u, val: sig(u) });
    }

    samples.forEach((s, idx) => {
      ctx.beginPath();
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(129, 140, 248, 0.5)' : 'rgba(168, 85, 247, 0.45)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i <= 240; i++) {
        const u = i / 240;
        const px = padX + u * plotW;
        const yVal = s.val * sinc((u - s.u) * N);
        const py = midY - yVal * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });

    const evalRecon = (u) => {
      let sum = 0;
      for (let n = -6; n <= N + 6; n++) {
        const un = n / N;
        sum += sig(un) * sinc((u - un) * N);
      }
      return sum;
    };

    ctx.beginPath();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= 260; i++) {
      const u = i / 260;
      const px = padX + u * plotW;
      const py = midY - evalRecon(u) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    samples.forEach((s) => {
      const px = padX + s.u * plotW;
      const py = midY - s.val * amp;

      ctx.strokeStyle = 'rgba(16, 185, 129, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, midY);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (st.alpha > 0.02) {
      const cx = Math.max(padX, Math.min(padX + plotW, st.smoothX));
      const u = (cx - padX) / plotW;
      const recVal = evalRecon(u);

      // Nearest sample sinc contribution
      let bestSample = samples[0];
      let bestDist = Infinity;
      samples.forEach((s) => {
        const d = Math.abs(u - s.u);
        if (d < bestDist) {
          bestDist = d;
          bestSample = s;
        }
      });
      const sincContrib = bestSample.val * sinc((u - bestSample.u) * N);

      drawCrosshairLine(ctx, cx, midY - amp * 1.15, midY + amp * 1.15, st.alpha);
      drawPulseDot(ctx, cx, midY - recVal * amp, '#22d3ee', st.alpha, timeSec);
      drawPulseDot(ctx, cx, midY - sincContrib * amp, '#a855f7', st.alpha, timeSec);

      drawTooltipBox(
        ctx, w, h, cx, midY - recVal * amp,
        [
          { text: `t/Ts = ${(u * N).toFixed(2)}` },
          { color: '#22d3ee', text: `Suma xr(t) = ${recVal.toFixed(3)}` },
          { color: '#a855f7', text: `Pulso x[${bestSample.n}]·sinc = ${sincContrib.toFixed(3)}` },
          { color: '#10b981', text: `Muestra x[${bestSample.n}] = ${bestSample.val.toFixed(3)}` }
        ],
        st.alpha
      );
    }
  }

  /* ========================================================================
     6. Block 6 Anti-Aliasing Filter & Oversampling (Interactive Hover!)
     ======================================================================== */
  function drawBlock6Filter(st, timeSec) {
    const setup = setupCanvas(document.getElementById('canvasBlock6Filter'));
    if (!setup) return;
    const { ctx, w, h } = setup;
    ctx.clearRect(0, 0, w, h);

    const padX = 32;
    const plotW = w - padX * 2;
    const baseY = h * 0.82;
    const topY = h * 0.2;
    const fH = baseY - topY;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    ctx.lineTo(padX + plotW, baseY);
    ctx.moveTo(padX, baseY);
    ctx.lineTo(padX, topY - 14);
    ctx.stroke();

    const bRatio = 0.22; // B sits at 22% of plotW -> full width = 4.54 * B
    const bX = padX + plotW * bRatio;
    const fsTightX = padX + plotW * 0.44;
    const fsOverX = padX + plotW * 0.82;

    // Mathematical filter magnitude models (0..1) in terms of f/B
    const evalIdeal = (fB) => (fB <= 1.0 ? 1.0 : 0.0);
    // 6th-order Butterworth-like tight filter near fc = 1.08B
    const evalTight = (fB) => 1.0 / Math.sqrt(1 + Math.pow(fB / 1.12, 12));
    // 2nd-order relaxed filter with oversampling fc = 1.45B
    const evalOver = (fB) => 1.0 / Math.sqrt(1 + Math.pow(fB / 1.55, 5));

    // Baseband signal triangle [0, B]
    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padX, baseY);
    ctx.lineTo(padX, topY + fH * 0.25);
    ctx.lineTo(bX, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ideal brick-wall at B
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(padX, topY);
    ctx.lineTo(bX, topY);
    ctx.lineTo(bX, baseY);
    ctx.stroke();
    ctx.restore();

    // Tight practical filter (amber)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const u = i / 220;
      const fB = u / bRatio;
      const px = padX + u * plotW;
      const py = baseY - evalTight(fB) * fH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Oversampled relaxed filter (emerald)
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 220; i++) {
      const u = i / 220;
      const fB = u / bRatio;
      const px = padX + u * plotW;
      const py = baseY - evalOver(fB) * fH;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Oversampled first replica at fsOverX
    ctx.fillStyle = 'rgba(129, 140, 248, 0.22)';
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fsOverX - (bX - padX), baseY);
    ctx.lineTo(fsOverX, topY + fH * 0.25);
    ctx.lineTo(fsOverX + (bX - padX) * 0.7, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText('0', padX - 4, baseY + 15);
    ctx.fillText('B', bX - 4, baseY + 15);
    ctx.fillText('fs (ajustado)', fsTightX - 30, baseY + 15);
    ctx.fillText('fs (sobremuestreo)', fsOverX - 58, baseY + 15);
    ctx.fillText('|H(f)|', padX + 6, topY - 4);

    if (st.alpha > 0.02) {
      const cx = Math.max(padX, Math.min(padX + plotW, st.smoothX));
      const u = (cx - padX) / plotW;
      const fB = u / bRatio;

      const hIdeal = evalIdeal(fB);
      const hTight = evalTight(fB);
      const hOver = evalOver(fB);
      const dbTight = hTight > 1e-4 ? (20 * Math.log10(hTight)).toFixed(1) : '-80.0';
      const dbOver = hOver > 1e-4 ? (20 * Math.log10(hOver)).toFixed(1) : '-80.0';

      drawCrosshairLine(ctx, cx, topY - 8, baseY + 4, st.alpha);
      drawPulseDot(ctx, cx, baseY - hIdeal * fH, '#94a3b8', st.alpha, timeSec);
      drawPulseDot(ctx, cx, baseY - hTight * fH, '#f59e0b', st.alpha, timeSec);
      drawPulseDot(ctx, cx, baseY - hOver * fH, '#10b981', st.alpha, timeSec);

      drawTooltipBox(
        ctx, w, h, cx, baseY - hOver * fH,
        [
          { text: `f = ${fB.toFixed(2)}·B` },
          { color: '#94a3b8', text: `Ideal: ${hIdeal.toFixed(2)}` },
          { color: '#f59e0b', text: `Ajustado: ${hTight.toFixed(2)} (${dbTight} dB)` },
          { color: '#10b981', text: `Sobremuestreo: ${hOver.toFixed(2)} (${dbOver} dB)` }
        ],
        st.alpha
      );
    }
  }

  const DRAWERS = {
    canvasBlock1Signals: drawBlock1Signals,
    canvasBlock1Dirac: drawBlock1Dirac,
    canvasBlock2Theorem: drawBlock2Theorem,
    canvasBlock2Nyquist: drawBlock2Nyquist,
    canvasBlock3Spectrum: drawBlock3Spectrum,
    canvasBlock4Sinc: drawBlock4Sinc,
    canvasBlock6Filter: drawBlock6Filter
  };

  function runHoverLoop(id) {
    const st = getHoverState(id);
    const drawFn = DRAWERS[id];
    if (!drawFn) return;

    function tick(now) {
      const timeSec = now * 0.001;
      const targetAlpha = st.inside ? 1 : 0;
      st.alpha += (targetAlpha - st.alpha) * 0.2;
      st.smoothX += (st.targetX - st.smoothX) * 0.28;
      st.smoothY += (st.targetY - st.smoothY) * 0.28;

      drawFn(st, timeSec);

      if (st.inside || st.alpha > 0.02) {
        st.rafId = requestAnimationFrame(tick);
      } else {
        st.alpha = 0;
        drawFn(st, timeSec);
        st.rafId = null;
      }
    }

    if (!st.rafId) {
      st.rafId = requestAnimationFrame(tick);
    }
  }

  function bindHoverListeners() {
    Object.keys(DRAWERS).forEach((id) => {
      const canvas = document.getElementById(id);
      if (!canvas || canvas.dataset.hoverBound) return;
      canvas.dataset.hoverBound = '1';

      canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const st = getHoverState(id);
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (!st.inside) {
          st.smoothX = x;
          st.smoothY = y;
        }
        st.inside = true;
        st.targetX = x;
        st.targetY = y;
        runHoverLoop(id);
      });

      canvas.addEventListener('mouseleave', () => {
        const st = getHoverState(id);
        st.inside = false;
        runHoverLoop(id);
      });
    });
  }

  function renderAllDiagrams() {
    bindHoverListeners();
    const nowSec = performance.now() * 0.001;
    Object.keys(DRAWERS).forEach((id) => {
      DRAWERS[id](getHoverState(id), nowSec);
    });
  }

  window.SlideDiagrams = {
    renderAll: renderAllDiagrams
  };
})();
