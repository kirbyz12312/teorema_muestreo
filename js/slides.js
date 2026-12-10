/**
 * Presentation Navigation, Code Tabs, Copy Toast, GRC Inspector,
 * Animated Nyquist Background Canvas, KaTeX & Prism Init
 */
(function () {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const sidebarDrawer = document.getElementById('sidebarDrawer');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const sidebarItems = Array.from(document.querySelectorAll('.sidebar-item'));
  const progressFill = document.getElementById('progressFill');
  const progressTrack = document.querySelector('.progress-track');
  const slideCounter = document.getElementById('slideCounter');
  const topbarSectionTitle = document.getElementById('topbarSectionTitle');
  const prevBtn = document.getElementById('prevSlideBtn');
  const nextBtn = document.getElementById('nextSlideBtn');
  const menuToggleBtn = document.getElementById('menuToggleBtn');
  const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const startDeckBtn = document.getElementById('startDeckBtn');
  const toastEl = document.getElementById('toast');

  let currentIndex = 0;
  let toastTimer = null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2000);
  }

  function updateUI() {
    const total = slides.length;
    slides.forEach((slide, idx) => {
      slide.classList.remove('active', 'prev-out');
      if (idx === currentIndex) {
        slide.classList.add('active');
        slide.scrollTop = 0;
      } else if (idx < currentIndex) {
        slide.classList.add('prev-out');
      }
    });

    sidebarItems.forEach((item) => {
      const target = Number(item.dataset.slide);
      item.classList.toggle('active', target === currentIndex);
    });

    const pct = ((currentIndex + 1) / total) * 100;
    progressFill.style.width = `${pct}%`;
    progressTrack.setAttribute('aria-valuenow', String(currentIndex + 1));
    slideCounter.textContent = `${pad2(currentIndex + 1)} / ${pad2(total)}`;
    topbarSectionTitle.textContent = slides[currentIndex].dataset.title || '';

    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex === total - 1;

    requestAnimationFrame(() => {
      if (window.SlideDiagrams) {
        window.SlideDiagrams.renderAll();
      }
      if (window.NyquistSimulator) {
        const isSimSlide = currentIndex === 9;
        window.NyquistSimulator.setActive(isSimSlide);
      }
    });
  }

  function goToSlide(index) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    if (clamped === currentIndex) return;
    currentIndex = clamped;
    updateUI();
  }

  function nextSlide() {
    goToSlide(currentIndex + 1);
  }

  function prevSlide() {
    goToSlide(currentIndex - 1);
  }

  function toggleSidebar(forceOpen) {
    const isOpen = typeof forceOpen === 'boolean'
      ? forceOpen
      : !sidebarDrawer.classList.contains('open');
    sidebarDrawer.classList.toggle('open', isOpen);
    sidebarBackdrop.classList.toggle('open', isOpen);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  prevBtn.addEventListener('click', prevSlide);
  nextBtn.addEventListener('click', nextSlide);
  startDeckBtn?.addEventListener('click', () => goToSlide(1));
  menuToggleBtn.addEventListener('click', () => toggleSidebar());
  sidebarCloseBtn.addEventListener('click', () => toggleSidebar(false));
  sidebarBackdrop.addEventListener('click', () => toggleSidebar(false));
  fullscreenBtn.addEventListener('click', toggleFullscreen);

  sidebarItems.forEach((item) => {
    item.addEventListener('click', () => {
      goToSlide(Number(item.dataset.slide));
      toggleSidebar(false);
    });
  });

  document.querySelectorAll('.member-card[data-goto]').forEach((card) => {
    card.addEventListener('click', () => {
      goToSlide(Number(card.dataset.goto));
    });
  });

  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const isRange = e.target && e.target.type === 'range';

    if (e.key === 'Escape') {
      toggleSidebar(false);
      return;
    }

    if (tag === 'input' && !isRange) return;
    if (tag === 'textarea' || tag === 'select') return;

    if (e.key === 'ArrowRight' && !isRange) {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'ArrowLeft' && !isRange) {
      e.preventDefault();
      prevSlide();
    } else if (e.key === 'PageDown') {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'PageUp') {
      e.preventDefault();
      prevSlide();
    } else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      toggleSidebar();
    }
  });

  // Code Tabs & Copy Buttons
  document.querySelectorAll('.code-panel').forEach((panel) => {
    const tabs = panel.querySelectorAll('.code-tab');
    const contents = panel.querySelectorAll('.code-content');
    const copyBtn = panel.querySelector('.copy-btn');

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const lang = tab.dataset.lang;
        tabs.forEach((t) => t.classList.toggle('active', t === tab));
        contents.forEach((c) => c.classList.toggle('active', c.dataset.lang === lang));
      });
    });

    copyBtn?.addEventListener('click', async () => {
      const activeContent = panel.querySelector('.code-content.active pre');
      if (!activeContent) return;
      const text = activeContent.innerText;

      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (_) {
          copied = false;
        }
      }

      if (!copied) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          copied = document.execCommand('copy');
        } catch (_) {
          copied = false;
        }
        document.body.removeChild(ta);
      }

      if (copied) {
        copyBtn.textContent = '✓ Copiado';
        copyBtn.classList.add('copied');
        showToast('✓ ¡Código copiado al portapapeles!');
        setTimeout(() => {
          copyBtn.textContent = '📋 Copiar';
          copyBtn.classList.remove('copied');
        }, 1800);
      }
    });
  });

  // Interactive GNU Radio Companion (GRC) Inspector (Slide 11)
  const grcData = {
    source: {
      title: 'Signal Source — Señal Continua de Referencia x(t)',
      desc: 'Genera el tono cosenoidal de prueba f0 (ajustable con slider de 500 Hz a 15 kHz) a la tasa maestra samp_rate = 32000 Hz para emular el dominio continuo.',
      param: 'Parámetro clave: samp_rate=32k, f0'
    },
    throttle: {
      title: 'Throttle — Regulador de Flujo en CPU',
      desc: 'Controla el ritmo de procesamiento en samp_rate = 32 kHz sin saturar la CPU cuando no hay hardware USRP/RTL-SDR conectado.',
      param: 'Parámetro clave: samp_rate = 32000'
    },
    delay: {
      title: 'Delay — Compensación del Retardo de Grupo FIR',
      desc: 'Retrasa x(t) en dly = (M-1)/2 muestras para que la señal continua original coincida exactamente con la fase de la señal reconstruida por el LPF.',
      param: 'Rama 0 -> In 0 de los Sinks'
    },
    vecsrc: {
      title: 'Vector Source — Tren de Impulsos de Dirac s(t)',
      desc: 'Emite periódicamente el vector [1, 0, ..., 0] de longitud decim (N), generando impulsos espaciados cada Ts = N / samp_rate (tasa efectiva fs_eff = samp_rate / N).',
      param: 'Vector: [1.0] + [0.0]*(N-1)'
    },
    multiply: {
      title: 'Multiply — Muestreador Ideal xs(t) = x(t)·s(t)',
      desc: 'Multiplica x(t) por el tren de impulsos s(t). Su salida (Rama 1) muestra las muestras discretas en tiempo y todas las réplicas espectrales ±f0 + k·fs en frecuencia.',
      param: 'Rama 1 -> In 1 de los Sinks'
    },
    lpf: {
      title: 'Low Pass Filter — Reconstrucción Ideal (fc = fs_eff / 2)',
      desc: 'Filtro FIR con ventana Hamming, corte en fs_eff/2 y ganancia = decim. Recupera x(t) si f0 < fs_eff/2, o deja pasar la réplica alias f_alias si f0 > fs_eff/2.',
      param: 'Rama 2 -> In 2 de los Sinks'
    },
    timesink: {
      title: 'QT GUI Time Sink (3 Entradas) — Tiempo Sincronizado',
      desc: 'Superpone simultáneamente x(t) original, las muestras puntuales xs(t) y la onda reconstruida/aliased xr(t) compensando el retardo de grupo del filtro FIR.',
      param: '3 Canales @ samp_rate = 32 kHz'
    },
    freqsink: {
      title: 'QT GUI Frequency Sink (3 Entradas) — Espectro y Aliasing',
      desc: 'Visualiza el tono ±f0 original, las réplicas periódicas cada fs_eff en [-16 kHz, +16 kHz] y la salida filtrada mostrando el pico alias cuando f0 > fs_eff/2.',
      param: 'FFT=2048 @ [-16 kHz, +16 kHz]'
    }
  };

  const grcBlocks = document.querySelectorAll('.grc-block[data-grc]');
  const grcTitle = document.getElementById('grcInspectorTitle');
  const grcDesc = document.getElementById('grcInspectorDesc');
  const grcParam = document.getElementById('grcInspectorParam');

  grcBlocks.forEach((blk) => {
    blk.addEventListener('click', () => {
      const key = blk.dataset.grc;
      const info = grcData[key];
      if (!info) return;
      grcBlocks.forEach((b) => b.classList.remove('selected'));
      blk.classList.add('selected');
      grcTitle.textContent = info.title;
      grcDesc.textContent = info.desc;
      grcParam.textContent = info.param;
    });
  });

  // =========================================================================
  // Animated Nyquist-Shannon Signal Background Canvas (#bg-signals-canvas)
  // =========================================================================
  const bgCanvas = document.getElementById('bg-signals-canvas');
  if (bgCanvas) {
    const bgCtx = bgCanvas.getContext('2d');
    let phase = 0;

    function resizeBg() {
      bgCanvas.width = window.innerWidth;
      bgCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeBg);
    resizeBg();

    function drawBackgroundSignal() {
      const w = bgCanvas.width;
      const h = bgCanvas.height;
      bgCtx.clearRect(0, 0, w, h);
      phase += 0.014;

      const centerY = h * 0.52;

      // 1. Subtle spectral replica bars along the bottom
      const numBars = 38;
      const barWidth = w / (numBars * 1.55);
      const gap = barWidth * 0.52;
      const startX = (w - numBars * (barWidth + gap)) / 2;

      for (let i = 0; i < numBars; i++) {
        const barH =
          Math.sin(phase * 1.15 + i * 0.28) * 34 +
          Math.cos(phase * 0.65 + i * 0.16) * 24 +
          52;
        const bx = startX + i * (barWidth + gap);
        const by = h - barH - 12;

        const grad = bgCtx.createLinearGradient(0, by, 0, h);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0.26)');
        grad.addColorStop(0.5, 'rgba(250, 204, 21, 0.12)');
        grad.addColorStop(1, 'rgba(3, 7, 18, 0)');
        bgCtx.fillStyle = grad;
        bgCtx.beginPath();
        if (bgCtx.roundRect) {
          bgCtx.roundRect(bx, by, barWidth, barH, [6, 6, 0, 0]);
        } else {
          bgCtx.rect(bx, by, barWidth, barH);
        }
        bgCtx.fill();
      }

      // 2. Primary bandlimited analog wave x(t) + secondary harmonic carrier
      const primaryY = (x) =>
        centerY +
        Math.sin(x * 0.0065 + phase) * 68 +
        Math.cos(x * 0.013 - phase * 0.7) * 32;

      // Secondary ghost wave
      bgCtx.beginPath();
      bgCtx.lineWidth = 2.2;
      bgCtx.strokeStyle = 'rgba(129, 140, 248, 0.34)';
      for (let x = 0; x <= w; x += 6) {
        const y = centerY + Math.sin(x * 0.011 - phase * 1.2) * 48;
        if (x === 0) bgCtx.moveTo(x, y);
        else bgCtx.lineTo(x, y);
      }
      bgCtx.stroke();

      // Primary continuous wave x(t)
      bgCtx.beginPath();
      bgCtx.lineWidth = 3.2;
      bgCtx.strokeStyle = 'rgba(34, 211, 238, 0.48)';
      for (let x = 0; x <= w; x += 5) {
        const y = primaryY(x);
        if (x === 0) bgCtx.moveTo(x, y);
        else bgCtx.lineTo(x, y);
      }
      bgCtx.stroke();

      // 3. Sampling impulses & discrete nodes x[n] riding along x(t)
      const TsPx = Math.max(46, w / 22);
      const offset = (phase * 18) % TsPx;
      for (let sx = -offset; sx <= w + TsPx; sx += TsPx) {
        if (sx < 0 || sx > w) continue;
        const sy = primaryY(sx);

        // Stem line
        bgCtx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
        bgCtx.lineWidth = 1.6;
        bgCtx.beginPath();
        bgCtx.moveTo(sx, centerY);
        bgCtx.lineTo(sx, sy);
        bgCtx.stroke();

        // Glowing sample node
        bgCtx.fillStyle = 'rgba(250, 204, 21, 0.72)';
        bgCtx.beginPath();
        bgCtx.arc(sx, sy, 5, 0, Math.PI * 2);
        bgCtx.fill();
      }

      requestAnimationFrame(drawBackgroundSignal);
    }

    drawBackgroundSignal();
  }

  // Resize listener (debounced)
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      window.SlideDiagrams?.renderAll();
      window.NyquistSimulator?.forceRedraw();
    }, 80);
  });

  function initLibraries() {
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false
      });
    }
    if (window.Prism && typeof window.Prism.highlightAll === 'function') {
      window.Prism.highlightAll();
    }
  }

  window.addEventListener('load', () => {
    initLibraries();
    updateUI();
  });

  document.addEventListener('DOMContentLoaded', () => {
    updateUI();
  });
})();
