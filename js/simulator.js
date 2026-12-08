/**
 * Real-Time 60 FPS Nyquist-Shannon Simulator (Time Domain + Frequency Domain)
 * with Smooth Animated Hover Crosshairs & Exact Value Tooltips
 * Slide 10 — Bloque 5
 */
(function () {
  const sliderF0 = document.getElementById('sliderF0');
  const sliderFs = document.getElementById('sliderFs');
  const valF0 = document.getElementById('valF0');
  const valFs = document.getElementById('valFs');
  const toggleSinc = document.getElementById('toggleSinc');
  const toggleRecon = document.getElementById('toggleRecon');
  const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));

  const mF0 = document.getElementById('mF0');
  const mFs = document.getElementById('mFs');
  const mRate = document.getElementById('mRate');
  const mNyq = document.getElementById('mNyq');
  const mAlias = document.getElementById('mAlias');
  const mStatus = document.getElementById('mStatus');
  const simExplanation = document.getElementById('simExplanation');

  const timeCanvas = document.getElementById('simTimeCanvas');
  const freqCanvas = document.getElementById('simFreqCanvas');

  if (!sliderF0 || !timeCanvas || !freqCanvas) return;

  const state = {
    f0: Number(sliderF0.value),
    fs: Number(sliderFs.value),
    showSinc: toggleSinc.checked,
    showRecon: toggleRecon.checked,
    active: false,
    dirty: true,
    rafId: null
  };

  const hoverTime = { inside: false, targetX: 0, targetY: 0, smoothX: 0, smoothY: 0, alpha: 0 };
  const hoverFreq = { inside: false, targetX: 0, targetY: 0, smoothX: 0, smoothY: 0, alpha: 0 };

  function sinc(u) {
    if (Math.abs(u) < 1e-6) return 1.0;
    const pu = Math.PI * u;
    return Math.sin(pu) / pu;
  }

  function computeMetrics() {
    const f0 = state.f0;
    const fs = state.fs;
    const nyquistRate = 2 * f0;
    const nyquistFreq = fs / 2;
    const k = Math.round(f0 / fs);
    const fAlias = Math.abs(f0 - k * fs);

    let mode = 'optimal';
    if (Math.abs(fAlias) < 1e-4 && f0 >= nyquistFreq) {
      mode = 'strobe';
    } else if (Math.abs(fs - nyquistRate) < 1e-4) {
      mode = 'nyquist';
    } else if (fs < nyquistRate) {
      mode = 'aliasing';
    }

    return { f0, fs, nyquistRate, nyquistFreq, fAlias, mode };
  }

  function updateMetricsUI(metrics) {
    const { f0, fs, nyquistRate, nyquistFreq, fAlias, mode } = metrics;

    valF0.textContent = `${f0.toFixed(1)} Hz`;
    valFs.textContent = `${fs.toFixed(1)} Hz`;
    mF0.textContent = `${f0.toFixed(1)} Hz`;
    mFs.textContent = `${fs.toFixed(1)} Hz`;
    mRate.textContent = `${nyquistRate.toFixed(1)} Hz`;
    mNyq.textContent = `${nyquistFreq.toFixed(1)} Hz`;

    mStatus.classList.remove('optimal', 'warning', 'danger');

    if (mode === 'optimal') {
      mAlias.textContent = 'Ninguna';
      mAlias.style.color = '#6ee7b7';
      mStatus.textContent = 'MUESTREO ÓPTIMO';
      mStatus.classList.add('optimal');
      simExplanation.textContent =
        `Con fs = ${fs.toFixed(1)} Hz > 2·f0 (${nyquistRate.toFixed(1)} Hz), las réplicas quedan fuera de [-${nyquistFreq.toFixed(1)}, +${nyquistFreq.toFixed(1)}] Hz y la reconstrucción coincide con x(t).`;
    } else if (mode === 'nyquist') {
      mAlias.textContent = `${nyquistFreq.toFixed(1)} Hz (Límite)`;
      mAlias.style.color = '#fcd34d';
      mStatus.textContent = 'LÍMITE DE NYQUIST';
      mStatus.classList.add('warning');
      simExplanation.textContent =
        `Exactamente en fs = 2·f0 (${fs.toFixed(1)} Hz). Las réplicas tocan ±fs/2; cualquier desfase o componente extra causaría distorsión.`;
    } else if (mode === 'strobe') {
      mAlias.textContent = '0.0 Hz (DC)';
      mAlias.style.color = '#fda4af';
      mStatus.textContent = 'ESTROBOSCÓPICO';
      mStatus.classList.add('danger');
      simExplanation.textContent =
        `Efecto estroboscópico: fs (${fs.toFixed(1)} Hz) es submúltiplo de f0 (${f0.toFixed(1)} Hz). Todas las muestras caen en el mismo punto de fase y se reconstruye una señal DC constante.`;
    } else {
      mAlias.textContent = `${fAlias.toFixed(1)} Hz`;
      mAlias.style.color = '#fda4af';
      mStatus.textContent = 'ALIASING ACTIVO';
      mStatus.classList.add('danger');
      simExplanation.textContent =
        `Submuestreo (fs < 2·f0): una réplica espectral invade [-${nyquistFreq.toFixed(1)}, +${nyquistFreq.toFixed(1)}] Hz generando una frecuencia falsa de ${fAlias.toFixed(1)} Hz.`;
    }
  }

  function prepareCanvas(canvas) {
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

  function drawPulseDot(ctx, x, y, color, alpha, timeSec) {
    if (alpha <= 0.02) return;
    const pulse = 1 + 0.25 * Math.sin(timeSec * 6.5);
    ctx.save();
    ctx.globalAlpha = alpha * 0.25;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 9 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, 4.4, 0, Math.PI * 2);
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
    const padY = 7;
    const lineH = 15;
    const boxW = maxLineW + padX * 2 + 12;
    const boxH = lines.length * lineH + padY * 2 - 2;

    let bx = anchorX + 14;
    if (bx + boxW > w - 8) bx = anchorX - boxW - 14;
    bx = Math.max(8, Math.min(w - boxW - 8, bx));

    let by = anchorY - boxH / 2;
    by = Math.max(8, Math.min(h - boxH - 8, by));

    ctx.fillStyle = 'rgba(3, 7, 18, 0.93)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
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

  function drawTimeDomain(metrics, timeSec) {
    const prep = prepareCanvas(timeCanvas);
    if (!prep) return;
    const { ctx, w, h } = prep;
    ctx.clearRect(0, 0, w, h);

    const padL = 38;
    const padR = 16;
    const padY = 18;
    const plotW = w - padL - padR;
    const midY = h * 0.5;
    const amp = (h - padY * 2) * 0.39;
    const tWin = 0.5;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    [-1, 0, 1].forEach((lvl) => {
      const y = midY - lvl * amp;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + plotW, y);
      ctx.stroke();
    });

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('+1', padL - 6, midY - amp + 4);
    ctx.fillText('0', padL - 6, midY + 4);
    ctx.fillText('-1', padL - 6, midY + amp + 4);

    ctx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const tx = padL + (i / 5) * plotW;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.moveTo(tx, padY);
      ctx.lineTo(tx, h - padY);
      ctx.stroke();
      ctx.fillText(`${(i * 0.1).toFixed(1)}s`, tx, h - 4);
    }

    const { f0, fs } = metrics;
    const Ts = 1.0 / fs;

    const nMin = Math.floor(-0.8 / Ts);
    const nMax = Math.ceil((tWin + 0.8) / Ts);
    const samples = [];
    for (let n = nMin; n <= nMax; n++) {
      const tn = n * Ts;
      samples.push({ n, tn, val: Math.cos(2 * Math.PI * f0 * tn) });
    }

    // 1. Original continuous signal x(t)
    const steps = 320;
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * tWin;
      const x = padL + (t / tWin) * plotW;
      const y = midY - Math.cos(2 * Math.PI * f0 * t) * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 2. Optional individual sinc pulses
    if (state.showSinc) {
      samples.forEach((s) => {
        if (s.tn < -Ts || s.tn > tWin + Ts) return;
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.42)';
        ctx.lineWidth = 1.1;
        for (let i = 0; i <= 140; i++) {
          const t = (i / 140) * tWin;
          const x = padL + (t / tWin) * plotW;
          const yVal = s.val * sinc((t - s.tn) / Ts);
          const y = midY - yVal * amp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
    }

    const evalRecon = (t) => {
      let sum = 0;
      for (let j = 0; j < samples.length; j++) {
        const s = samples[j];
        sum += s.val * sinc((t - s.tn) / Ts);
      }
      return sum;
    };

    const reconColor = metrics.mode === 'aliasing' || metrics.mode === 'strobe' ? '#f43f5e' : '#f59e0b';

    // 3. Optional Whittaker-Shannon reconstructed curve xr(t)
    if (state.showRecon) {
      ctx.beginPath();
      ctx.strokeStyle = reconColor;
      ctx.lineWidth = 2.4;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * tWin;
        const x = padL + (t / tWin) * plotW;
        const y = midY - evalRecon(t) * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 4. Discrete samples x[n]
    samples.forEach((s) => {
      if (s.tn < -1e-6 || s.tn > tWin + 1e-6) return;
      const x = padL + (s.tn / tWin) * plotW;
      const y = midY - s.val * amp;

      ctx.strokeStyle = 'rgba(16, 185, 129, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, midY);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#030712';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // 5. Interactive Hover Crosshair & Tooltip
    if (hoverTime.alpha > 0.02) {
      const cx = Math.max(padL, Math.min(padL + plotW, hoverTime.smoothX));
      const t = ((cx - padL) / plotW) * tWin;
      const xVal = Math.cos(2 * Math.PI * f0 * t);
      const rVal = evalRecon(t);
      const nearN = Math.round(t / Ts);
      const nearTn = nearN * Ts;
      const nearVal = Math.cos(2 * Math.PI * f0 * nearTn);

      ctx.save();
      ctx.globalAlpha = hoverTime.alpha * 0.65;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, padY);
      ctx.lineTo(cx, h - padY);
      ctx.stroke();
      ctx.restore();

      drawPulseDot(ctx, cx, midY - xVal * amp, '#38bdf8', hoverTime.alpha, timeSec);
      if (state.showRecon) {
        drawPulseDot(ctx, cx, midY - rVal * amp, reconColor, hoverTime.alpha, timeSec);
      }
      if (nearTn >= 0 && nearTn <= tWin) {
        drawPulseDot(ctx, padL + (nearTn / tWin) * plotW, midY - nearVal * amp, '#10b981', hoverTime.alpha, timeSec);
      }

      drawTooltipBox(
        ctx, w, h, cx, midY - xVal * amp,
        [
          { text: `t = ${t.toFixed(3)} s` },
          { color: '#38bdf8', text: `x(t) = ${xVal.toFixed(3)}` },
          { color: reconColor, text: `xr(t) = ${rVal.toFixed(3)} (err ${Math.abs(xVal - rVal).toFixed(3)})` },
          { color: '#10b981', text: `Muestra x[${nearN}] = ${nearVal.toFixed(3)}` }
        ],
        hoverTime.alpha
      );
    }
  }

  function drawFrequencyDomain(metrics, timeSec) {
    const prep = prepareCanvas(freqCanvas);
    if (!prep) return;
    const { ctx, w, h } = prep;
    ctx.clearRect(0, 0, w, h);

    const padL = 24;
    const padR = 24;
    const plotW = w - padL - padR;
    const baseY = h * 0.78;
    const peakH = h * 0.52;
    const fMaxSpan = 85;

    const fToX = (f) => padL + ((f + fMaxSpan) / (2 * fMaxSpan)) * plotW;
    const xToF = (x) => ((x - padL) / plotW) * (2 * fMaxSpan) - fMaxSpan;
    const { f0, fs, nyquistFreq, mode } = metrics;

    const xNyqL = fToX(-nyquistFreq);
    const xNyqR = fToX(nyquistFreq);
    const isBad = mode === 'aliasing' || mode === 'strobe';

    ctx.fillStyle = isBad ? 'rgba(244, 63, 94, 0.11)' : 'rgba(16, 185, 129, 0.11)';
    ctx.fillRect(xNyqL, 16, xNyqR - xNyqL, baseY - 16);

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = isBad ? 'rgba(244, 63, 94, 0.65)' : 'rgba(16, 185, 129, 0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(xNyqL, 16);
    ctx.lineTo(xNyqL, baseY);
    ctx.moveTo(xNyqR, 16);
    ctx.lineTo(xNyqR, baseY);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, baseY);
    ctx.lineTo(padL + plotW, baseY);
    ctx.moveTo(fToX(0), baseY + 5);
    ctx.lineTo(fToX(0), 12);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    [-80, -60, -40, -20, 0, 20, 40, 60, 80].forEach((ft) => {
      const tx = fToX(ft);
      ctx.fillText(`${ft}`, tx, baseY + 14);
    });

    ctx.fillStyle = isBad ? '#fda4af' : '#6ee7b7';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(`-fs/2`, xNyqL, 26);
    ctx.fillText(`+fs/2`, xNyqR, 26);

    const spectralLines = [];
    const drawImpulse = (freq, color, heightScale, labelText, kind) => {
      if (freq < -fMaxSpan || freq > fMaxSpan) return;
      const x = fToX(freq);
      const topY = baseY - peakH * heightScale;
      spectralLines.push({ freq, x, topY, color, kind });

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x, topY);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, topY - 5);
      ctx.lineTo(x - 4, topY + 3);
      ctx.lineTo(x + 4, topY + 3);
      ctx.closePath();
      ctx.fill();

      if (labelText) {
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(labelText, x, topY - 9);
      }
    };

    const maxK = Math.ceil((fMaxSpan + f0) / fs) + 1;
    for (let k = -maxK; k <= maxK; k++) {
      if (k === 0) continue;
      [-f0, +f0].forEach((baseFreq) => {
        const repFreq = baseFreq + k * fs;
        if (Math.abs(repFreq) > fMaxSpan) return;
        const insideNyquist = Math.abs(repFreq) <= nyquistFreq + 1e-4;
        if (insideNyquist) {
          drawImpulse(repFreq, '#f43f5e', 0.95, `${repFreq.toFixed(1)}Hz`, 'Alias (En Banda Base)');
        } else {
          drawImpulse(repFreq, '#818cf8', 0.72, null, `Réplica k=${k}`);
        }
      });
    }

    drawImpulse(-f0, '#22d3ee', 0.92, `-${f0.toFixed(1)}`, 'Espectro Original');
    drawImpulse(+f0, '#22d3ee', 0.92, `+${f0.toFixed(1)}`, 'Espectro Original');

    // Interactive Hover Crosshair & Nearest Spectral Peak Inspector
    if (hoverFreq.alpha > 0.02) {
      const cx = Math.max(padL, Math.min(padL + plotW, hoverFreq.smoothX));
      const fCursor = xToF(cx);
      const inWindow = Math.abs(fCursor) <= nyquistFreq;

      ctx.save();
      ctx.globalAlpha = hoverFreq.alpha * 0.65;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, 14);
      ctx.lineTo(cx, baseY);
      ctx.stroke();
      ctx.restore();

      let nearest = spectralLines[0];
      let minD = Infinity;
      spectralLines.forEach((sp) => {
        const d = Math.abs(sp.freq - fCursor);
        if (d < minD) {
          minD = d;
          nearest = sp;
        }
      });

      if (nearest) {
        drawPulseDot(ctx, nearest.x, nearest.topY, nearest.color, hoverFreq.alpha, timeSec);
      }

      drawTooltipBox(
        ctx, w, h, cx, baseY - peakH * 0.5,
        [
          { text: `Cursor f = ${fCursor.toFixed(1)} Hz` },
          { color: inWindow ? '#10b981' : '#94a3b8', text: inWindow ? 'Dentro de [-fs/2, +fs/2]' : 'Fuera de banda base' },
          ...(nearest ? [{ color: nearest.color, text: `Pico cercano: ${nearest.freq.toFixed(1)} Hz (${nearest.kind})` }] : [])
        ],
        hoverFreq.alpha
      );
    }
  }

  function stepHover(hObj) {
    const targetAlpha = hObj.inside ? 1 : 0;
    const prevAlpha = hObj.alpha;
    hObj.alpha += (targetAlpha - hObj.alpha) * 0.2;
    hObj.smoothX += (hObj.targetX - hObj.smoothX) * 0.28;
    hObj.smoothY += (hObj.targetY - hObj.smoothY) * 0.28;
    return hObj.inside || hObj.alpha > 0.02 || Math.abs(hObj.alpha - prevAlpha) > 0.005;
  }

  function renderFrame(now) {
    const timeSec = (now || performance.now()) * 0.001;
    const animTime = stepHover(hoverTime);
    const animFreq = stepHover(hoverFreq);

    if (state.dirty || animTime || animFreq) {
      const metrics = computeMetrics();
      updateMetricsUI(metrics);
      drawTimeDomain(metrics, timeSec);
      drawFrequencyDomain(metrics, timeSec);
      state.dirty = false;
    }

    if (state.active) {
      state.rafId = requestAnimationFrame(renderFrame);
    } else {
      state.rafId = null;
    }
  }

  function markDirty() {
    state.dirty = true;
    if (!state.rafId && state.active) {
      state.rafId = requestAnimationFrame(renderFrame);
    } else if (!state.active) {
      updateMetricsUI(computeMetrics());
    }
  }

  // Hover listeners on Simulator Canvases
  function bindSimHover(canvas, hObj) {
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (!hObj.inside) {
        hObj.smoothX = x;
        hObj.smoothY = y;
      }
      hObj.inside = true;
      hObj.targetX = x;
      hObj.targetY = y;
      state.dirty = true;
    });

    canvas.addEventListener('mouseleave', () => {
      hObj.inside = false;
      state.dirty = true;
    });
  }

  bindSimHover(timeCanvas, hoverTime);
  bindSimHover(freqCanvas, hoverFreq);

  sliderF0.addEventListener('input', () => {
    state.f0 = Number(sliderF0.value);
    presetBtns.forEach((b) => b.classList.remove('active'));
    markDirty();
  });

  sliderFs.addEventListener('input', () => {
    state.fs = Number(sliderFs.value);
    presetBtns.forEach((b) => b.classList.remove('active'));
    markDirty();
  });

  toggleSinc.addEventListener('change', () => {
    state.showSinc = toggleSinc.checked;
    markDirty();
  });

  toggleRecon.addEventListener('change', () => {
    state.showRecon = toggleRecon.checked;
    markDirty();
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f0 = Number(btn.dataset.f0);
      const fs = Number(btn.dataset.fs);
      state.f0 = f0;
      state.fs = fs;
      sliderF0.value = String(f0);
      sliderFs.value = String(fs);
      presetBtns.forEach((b) => b.classList.toggle('active', b === btn));
      markDirty();
    });
  });

  window.NyquistSimulator = {
    setActive(isActive) {
      state.active = isActive;
      if (isActive) {
        state.dirty = true;
        if (!state.rafId) {
          state.rafId = requestAnimationFrame(renderFrame);
        }
      } else if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
    },
    forceRedraw() {
      state.dirty = true;
      if (state.active && !state.rafId) {
        state.rafId = requestAnimationFrame(renderFrame);
      }
    }
  };
})();
