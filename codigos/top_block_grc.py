#!/usr/bin/env python3
"""
Simulacion Completa del Teorema de Muestreo en GNU Radio Companion (GRC)
Bloque 5 — Expositor 5: Uturunco Cuela, Zaul Francisco (UNSA - EPIT)

Permite observar simultaneamente en tiempo real:
  Canal 0: Senal original continua x(t) a samp_rate = 32 kHz
  Canal 1: Tren de muestras x_s(t) = x(t) * s(t) y sus replicas espectrales +-f0 + k*fs
  Canal 2: Senal reconstruida x_r(t) por LPF en fc = fs_eff/2 (o tono alias cuando f0 > fs_eff/2)

Requiere GNU Radio 3.10+ (gnuradio) y PyQt5.
"""

import sys
from gnuradio import analog, blocks, filter, gr, qtgui
from gnuradio.filter import firdes
from gnuradio.fft import window
from PyQt5 import Qt
import sip


class sampling_nyquist_tb(gr.top_block, Qt.QWidget):
    def __init__(self, f0=1500.0, samp_rate=32000.0, decim=4):
        gr.top_block.__init__(self, "Teorema de Muestreo Nyquist-Shannon — GRC")
        Qt.QWidget.__init__(self)
        self.setWindowTitle("Teorema de Muestreo (Muestras, Replicas y Aliasing) — GNU Radio")
        self.resize(1100, 760)

        self.samp_rate = samp_rate
        self.f0 = f0
        self.decim = decim

        layout = Qt.QVBoxLayout()
        self.setLayout(layout)

        # Controles interactivos en vivo (f0 y decimacion N)
        controls_row = Qt.QHBoxLayout()
        self.lbl_info = Qt.QLabel()
        self.slider_f0 = Qt.QSlider(Qt.Qt.Horizontal)
        self.slider_f0.setRange(500, 15000)
        self.slider_f0.setSingleStep(250)
        self.slider_f0.setValue(int(f0))

        self.slider_decim = Qt.QSlider(Qt.Qt.Horizontal)
        self.slider_decim.setRange(2, 16)
        self.slider_decim.setValue(int(decim))

        controls_row.addWidget(Qt.QLabel("f0 (Hz):"))
        controls_row.addWidget(self.slider_f0)
        controls_row.addWidget(Qt.QLabel("Decimacion N:"))
        controls_row.addWidget(self.slider_decim)
        controls_row.addWidget(self.lbl_info)
        layout.addLayout(controls_row)

        # Calculo de taps FIR y retardo de grupo constante (transition_width fijo = 400 Hz)
        self.transition_width = 400.0
        taps = self._build_lpf_taps()
        delay_samples = (len(taps) - 1) // 2

        # 1. Generador de senal continua de referencia x(t) y regulador Throttle
        self.src = analog.sig_source_f(samp_rate, analog.GR_COS_WAVE, f0, 1.0, 0)
        self.throttle = blocks.throttle(gr.sizeof_float, samp_rate, True)

        # 2. Tren de impulsos de Dirac discreto s(t) = N * sum delta[m - k*N]
        self.impulse_train = blocks.vector_source_f(self._build_impulse_vec(), True, 1, [])
        self.sampler_mult = blocks.multiply_vff(1)

        # 3. Filtro Paso Bajo Ideal aproximado (FIR) con corte en fc = fs_eff / 2
        self.lpf = filter.fir_filter_fff(1, taps)

        # 4. Alineacion temporal de x(t) y x_s(t) con el retardo del filtro FIR
        self.delay_orig = blocks.delay(gr.sizeof_float, delay_samples)
        self.delay_samp = blocks.delay(gr.sizeof_float, delay_samples)

        # 5. Sinks graficos de 3 canales (Tiempo y Frecuencia sobre la grilla de 32 kHz)
        self.time_sink = qtgui.time_sink_f(1024, samp_rate, "Dominio del Tiempo (Original, Muestras y Reconstruida)", 3)
        self.time_sink.set_y_axis(-1.6, 1.6)
        self.time_sink.enable_autoscale(False)
        self.time_sink.set_line_label(0, "Original x(t)")
        self.time_sink.set_line_label(1, "Muestras xs(t)")
        self.time_sink.set_line_label(2, "Reconstruida / Alias xr(t)")
        self.time_sink.set_line_style(1, 1)     # Pulsos desde cero hasta cada muestra x[n]
        self.time_sink.set_line_marker(1, 0)   # Marcadores circulares en cada muestra

        self.freq_sink = qtgui.freq_sink_f(2048, window.WIN_BLACKMAN_hARRIS, 0, samp_rate,
                                           "Espectro FFT: Tono Original, Replicas +-k*fs y Alias", 3)
        self.freq_sink.set_y_axis(-100, 10)
        self.freq_sink.set_line_label(0, "Espectro Original X(f)")
        self.freq_sink.set_line_label(1, "Espectro Muestreado Xs(f) (Replicas)")
        self.freq_sink.set_line_label(2, "Salida LPF (Reconstruida / Alias)")

        layout.addWidget(sip.wrapinstance(self.time_sink.qwidget(), Qt.QWidget))
        layout.addWidget(sip.wrapinstance(self.freq_sink.qwidget(), Qt.QWidget))

        # Conexiones del grafo de flujo
        self.connect(self.src, self.throttle)

        # Rama 0: Senal original
        self.connect(self.throttle, self.delay_orig, (self.time_sink, 0))
        self.connect(self.throttle, (self.freq_sink, 0))

        # Rama 1: Muestreo ideal x_s(t) = x(t) * s(t)
        self.connect(self.throttle, (self.sampler_mult, 0))
        self.connect(self.impulse_train, (self.sampler_mult, 1))
        self.connect(self.sampler_mult, self.delay_samp, (self.time_sink, 1))
        self.connect(self.sampler_mult, (self.freq_sink, 1))

        # Rama 2: Reconstruccion paso bajo en fc = fs_eff / 2
        self.connect(self.sampler_mult, self.lpf)
        self.connect(self.lpf, (self.time_sink, 2))
        self.connect(self.lpf, (self.freq_sink, 2))

        self.slider_f0.valueChanged.connect(self._on_params_changed)
        self.slider_decim.valueChanged.connect(self._on_params_changed)
        self._update_label()

    def _build_impulse_vec(self):
        vec = [0.0] * self.decim
        vec[0] = 1.0  # Impulsos unitarios para visualizar x[n] en [-1, +1]
        return vec

    def _build_lpf_taps(self):
        fs_eff = self.samp_rate / self.decim
        cutoff = min((fs_eff / 2.0) - 50.0, (self.samp_rate / 2.0) - 500.0)
        cutoff = max(200.0, cutoff)
        # Ganancia = decim para compensar 1/Ts y recuperar amplitud unitaria
        return firdes.low_pass(float(self.decim), self.samp_rate, cutoff, self.transition_width, window.WIN_HAMMING)

    def _update_label(self):
        fs_eff = self.samp_rate / self.decim
        f_nyq = fs_eff / 2.0
        k = round(self.f0 / fs_eff)
        f_alias = abs(self.f0 - k * fs_eff)
        estado = "OPTIMO" if self.f0 < f_nyq else f"ALIASING ({f_alias:.0f} Hz)"
        self.lbl_info.setText(f"f0={self.f0:.0f} Hz | fs_eff={fs_eff:.0f} Hz | fs/2={f_nyq:.0f} Hz | {estado}")

    def _on_params_changed(self):
        self.f0 = float(self.slider_f0.value())
        self.decim = int(self.slider_decim.value())
        self.src.set_frequency(self.f0)
        self.impulse_train.set_data(self._build_impulse_vec(), [])
        self.lpf.set_taps(self._build_lpf_taps())
        self._update_label()


def main():
    app = Qt.QApplication(sys.argv)
    tb = sampling_nyquist_tb(f0=1500.0, samp_rate=32000.0, decim=4)
    tb.start()
    tb.show()
    app.exec_()
    tb.stop()
    tb.wait()


if __name__ == "__main__":
    main()
