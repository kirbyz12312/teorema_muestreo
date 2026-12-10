#!/usr/bin/env python3
"""
CODIGO MAESTRO EN PYTHON: TEOREMA DE MUESTREO DE NYQUIST-SHANNON
UNSA - Escuela Profesional de Ingenieria de Telecomunicaciones (EPIT)

Incluye todos los scripts y simulaciones de los Bloques 1 al 6 de la exposicion.
Uso:
  python maestro_nyquist.py           -> Muestra todas las figuras en pantalla
  python maestro_nyquist.py --save    -> Guarda capturas PNG en ../informe/imagenes
"""

import argparse
from pathlib import Path
import numpy as np
import matplotlib.pyplot as plt


def bloque1_dirac(save_dir: Path | None = None):
    """Bloque 1: Senal continua x(t), tren de impulsos de Dirac s(t) y xs(t)."""
    t_cont = np.linspace(0.0, 1.0, 2000)
    x_cont = 0.72 * np.sin(2 * np.pi * 1.8 * t_cont + 0.4) + 0.25 * np.cos(2 * np.pi * 3.6 * t_cont)

    n_imp = 14
    t_imp = np.linspace(0.0, 1.0, n_imp + 1)
    x_samp = 0.72 * np.sin(2 * np.pi * 1.8 * t_imp + 0.4) + 0.25 * np.cos(2 * np.pi * 3.6 * t_imp)

    fig, axes = plt.subplots(3, 1, figsize=(9.5, 6.2), sharex=True)
    axes[0].plot(t_cont, x_cont, color="#0284c7", linewidth=2.0)
    axes[0].set_title("Bloque 1 — 1) Señal analógica continua x(t)")
    axes[0].set_ylabel("Amplitud")
    axes[0].grid(True, alpha=0.35)

    axes[1].stem(t_imp, np.ones_like(t_imp), linefmt="C1-", markerfmt="C1^", basefmt="k-")
    axes[1].set_title("2) Tren de impulsos de Dirac s(t) = Σ δ(t - nTs)")
    axes[1].set_ylabel("Impulso")
    axes[1].set_ylim(0, 1.3)
    axes[1].grid(True, alpha=0.35)

    axes[2].plot(t_cont, x_cont, "--", color="#64748b", linewidth=1.2, label="Envolvente x(t)")
    axes[2].stem(t_imp, x_samp, linefmt="g-", markerfmt="go", basefmt="k-", label="x_s(t)")
    axes[2].set_title("3) Señal muestreada ideal xs(t) = x(t)·s(t)")
    axes[2].set_xlabel("Tiempo [s]")
    axes[2].set_ylabel("Amplitud")
    axes[2].grid(True, alpha=0.35)
    axes[2].legend(loc="upper right")

    fig.tight_layout()
    if save_dir:
        fig.savefig(save_dir / "py_fig1_senales_dirac.png", dpi=250)
        plt.close(fig)


def bloque2_nyquist(save_dir: Path | None = None):
    """Bloque 2: Discretizacion respetando la tasa de Nyquist (fs > 2*f0) vs limite."""
    f0 = 10.0
    fs_nyquist = 2 * f0
    fs = 50.0

    t_cont = np.linspace(0, 0.3, 1000)
    x_cont = np.sin(2 * np.pi * f0 * t_cont)

    ts = 1.0 / fs
    t_samp = np.arange(0, 0.3 + ts / 2, ts)
    x_samp = np.sin(2 * np.pi * f0 * t_samp)

    ts_crit = 1.0 / fs_nyquist
    t_crit = np.arange(0, 0.3 + ts_crit / 2, ts_crit)
    x_crit = np.sin(2 * np.pi * f0 * t_crit)

    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(9.5, 5.8), sharex=True)
    ax1.plot(t_cont, x_cont, label=f"x(t) continua ({f0:.0f} Hz)", linewidth=1.9)
    ax1.stem(t_samp, x_samp, linefmt="g-", markerfmt="go", basefmt="k-", label=f"x[n] (fs={fs:.0f} Hz)")
    ax1.set_title("Bloque 2 — Condición de Nyquist: fs = 50 Hz > 2·f0 (20 Hz)")
    ax1.set_ylabel("Amplitud")
    ax1.grid(True, alpha=0.35)
    ax1.legend(loc="upper right")

    ax2.plot(t_cont, x_cont, "--", alpha=0.65, label="x(t) continua")
    ax2.stem(t_crit, x_crit, linefmt="C1-", markerfmt="C1o", basefmt="k-", label="Muestras críticas fs = 2·f0")
    ax2.set_title("Límite Crítico: fs = 2·f0 = 20 Hz (Ambigüedad en cruces por cero)")
    ax2.set_xlabel("Tiempo [s]")
    ax2.set_ylabel("Amplitud")
    ax2.grid(True, alpha=0.35)
    ax2.legend(loc="upper right")

    fig.tight_layout()
    if save_dir:
        fig.savefig(save_dir / "py_fig2_nyquist_condicion.png", dpi=250)
        plt.close(fig)


def bloque3_aliasing_fft(save_dir: Path | None = None):
    """Bloque 3: Analisis FFT multi-tono (10 Hz + 42 Hz a fs = 50 Hz -> alias en 8 Hz)."""
    fs = 50.0
    n_fft = 512
    t = np.arange(n_fft) / fs
    x = 1.0 * np.cos(2 * np.pi * 10 * t) + 0.8 * np.cos(2 * np.pi * 42 * t)

    freqs = np.fft.rfftfreq(n_fft, d=1 / fs)
    mag = (2.0 / n_fft) * np.abs(np.fft.rfft(x))

    fig, ax = plt.subplots(figsize=(9.5, 4.6))
    ax.stem(freqs, mag, basefmt="k-")
    ax.axvline(fs / 2, color="r", linestyle="--", linewidth=1.6, label="Frecuencia de Nyquist (25 Hz)")
    ax.annotate("Alias de 42 Hz -> 8 Hz", xy=(8.0, 0.8), xytext=(11.5, 0.88),
                arrowprops=dict(arrowstyle="->", color="crimson"), color="crimson", fontweight="bold")
    ax.set_title("Bloque 3 — FFT Multi-tono (fs = 50 Hz): 42 Hz se pliega a f_alias = 8 Hz")
    ax.set_xlabel("Frecuencia [Hz]")
    ax.set_ylabel("Magnitud |X(f)|")
    ax.set_xlim(0, fs / 2 + 2)
    ax.grid(True, alpha=0.35)
    ax.legend(loc="upper right")

    fig.tight_layout()
    if save_dir:
        fig.savefig(save_dir / "py_fig3_aliasing_fft.png", dpi=250)
        plt.close(fig)


def bloque4_whittaker_shannon(save_dir: Path | None = None):
    """Bloque 4: Reconstruccion ideal mediante suma de pulsos sinc."""
    f0, fs = 3.0, 14.0
    ts = 1.0 / fs
    t = np.linspace(0.0, 0.6, 1000)
    n = np.arange(-12, 22)
    t_n = n * ts
    x_n = np.cos(2 * np.pi * f0 * t_n) + 0.4 * np.sin(2 * np.pi * 2 * f0 * t_n)

    sinc_matrix = np.sinc((t[:, None] - t_n[None, :]) / ts)
    x_rec = sinc_matrix @ x_n
    x_orig = np.cos(2 * np.pi * f0 * t) + 0.4 * np.sin(2 * np.pi * 2 * f0 * t)

    fig, ax = plt.subplots(figsize=(9.5, 4.8))
    for tk, xk in zip(t_n, x_n):
        if 0.0 <= tk <= 0.6:
            ax.plot(t, xk * np.sinc((t - tk) / ts), color="#818cf8", alpha=0.45, linewidth=1.0)
    ax.plot(t, x_orig, "--", color="#1e293b", alpha=0.75, label="Original x(t)")
    ax.plot(t, x_rec, "c", linewidth=2.2, label="Reconstruida (Whittaker-Shannon)")
    ax.stem(t_n, x_n, linefmt="g-", markerfmt="go", basefmt=" ", label="Muestras x[n]")
    ax.set_xlim(0, 0.6)
    ax.set_title("Bloque 4 — Superposición de Pulsos Sinc y Reconstrucción Ideal")
    ax.set_xlabel("Tiempo [s]")
    ax.set_ylabel("Amplitud")
    ax.grid(True, alpha=0.35)
    ax.legend(loc="upper right")

    fig.tight_layout()
    if save_dir:
        fig.savefig(save_dir / "py_fig4_whittaker_shannon.png", dpi=250)
        plt.close(fig)


def bloque5_escenarios_simulador(save_dir: Path | None = None):
    """Bloque 5: Comparativa de los 4 escenarios clave del simulador interactivo."""
    escenarios = [
        (8.0, 28.0, "1) Muestreo Óptimo (f0=8, fs=28 Hz)"),
        (10.0, 20.0, "2) Límite de Nyquist (f0=10, fs=20 Hz)"),
        (14.0, 18.0, "3) Submuestreo / Aliasing (f0=14, fs=18 -> 4 Hz)"),
        (10.0, 10.0, "4) Efecto Estroboscópico (f0=10, fs=10 -> DC)"),
    ]
    t = np.linspace(0.0, 0.5, 900)
    fig, axes = plt.subplots(2, 2, figsize=(10.5, 6.2), sharex=True, sharey=True)

    for ax, (f0, fs, title) in zip(axes.flat, escenarios):
        ts = 1.0 / fs
        n = np.arange(-20, int(0.5 / ts) + 21)
        tn = n * ts
        xn = np.cos(2 * np.pi * f0 * tn)
        xr = np.sinc((t[:, None] - tn[None, :]) / ts) @ xn
        xt = np.cos(2 * np.pi * f0 * t)

        vis = (tn >= 0.0) & (tn <= 0.5)
        ax.plot(t, xt, "--", color="#38bdf8", linewidth=1.3, label="Original x(t)")
        ax.plot(t, xr, color="#e11d48", linewidth=2.0, label="Reconstruida xr(t)")
        ax.stem(tn[vis], xn[vis], linefmt="g-", markerfmt="go", basefmt=" ", label="x[n]")
        ax.set_title(title, fontsize=10)
        ax.set_ylim(-1.3, 1.3)
        ax.grid(True, alpha=0.35)

    axes[0, 0].legend(loc="upper right", fontsize=8)
    fig.suptitle("Bloque 5 — Escenarios del Simulador Interactivo de Muestreo", fontweight="bold")
    fig.tight_layout()
    if save_dir:
        fig.savefig(save_dir / "py_fig5_escenarios_simulador.png", dpi=250)
        plt.close(fig)


def bloque6_antialiasing(save_dir: Path | None = None):
    """Bloque 6: Respuesta de filtros Anti-Aliasing vs Sobremuestreo."""
    f_norm = np.linspace(0.0, 4.5, 1000)
    h_ideal = (f_norm <= 1.0).astype(float)
    h_tight = 1.0 / np.sqrt(1.0 + (f_norm / 1.12) ** 12)
    h_over = 1.0 / np.sqrt(1.0 + (f_norm / 1.55) ** 5)

    fig, ax = plt.subplots(figsize=(9.5, 4.6))
    ax.plot(f_norm, h_ideal, "k--", linewidth=1.7, label="Ideal (Brick-wall)")
    ax.plot(f_norm, h_tight, color="#d97706", linewidth=2.2, label="Ajustado (fs ≈ 2.2B)")
    ax.plot(f_norm, h_over, color="#059669", linewidth=2.4, label="Sobremuestreo (fs ≫ 2B)")
    ax.axvline(1.0, color="#0284c7", linestyle=":", linewidth=1.5, label="Ancho de banda B")
    ax.set_title("Bloque 6 — Filtros Anti-Aliasing: Imposibilidad Brick-Wall vs. Sobremuestreo")
    ax.set_xlabel("Frecuencia normalizada (f / B)")
    ax.set_ylabel("Magnitud |H(f)|")
    ax.set_ylim(0, 1.12)
    ax.grid(True, alpha=0.35)
    ax.legend(loc="upper right")

    fig.tight_layout()
    if save_dir:
        fig.savefig(save_dir / "py_fig6_antialiasing_sobremuestreo.png", dpi=250)
        plt.close(fig)


def main():
    parser = argparse.ArgumentParser(description="Codigo maestro Nyquist-Shannon (Python)")
    parser.add_argument("--save", action="store_true", help="Guarda figuras PNG en ../informe/imagenes")
    args = parser.parse_args()

    save_dir = None
    if args.save:
        save_dir = Path(__file__).resolve().parent.parent / "informe" / "imagenes"
        save_dir.mkdir(parents=True, exist_ok=True)
        print(f"Guardando figuras Python en: {save_dir}")

    bloque1_dirac(save_dir)
    bloque2_nyquist(save_dir)
    bloque3_aliasing_fft(save_dir)
    bloque4_whittaker_shannon(save_dir)
    bloque5_escenarios_simulador(save_dir)
    bloque6_antialiasing(save_dir)

    if not args.save:
        plt.show()
    else:
        print("Todas las figuras Python se guardaron correctamente.")


if __name__ == "__main__":
    main()
