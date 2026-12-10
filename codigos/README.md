# Códigos Maestros — Teorema de Muestreo de Nyquist-Shannon (UNSA / EPIT)

Esta carpeta reúne todos los códigos fuente empleados en la exposición web y en la elaboración del informe técnico:

- `maestro_nyquist.m`: Código maestro en **MATLAB** con las secciones correspondientes a los Bloques 1 al 6 (tren de impulsos de Dirac, condición $f_s > 2f_0$, FFT multi-tono con *aliasing*, interpolación de Whittaker-Shannon, 4 escenarios del simulador y filtros anti-aliasing).
- `capturar_graficas_matlab.m`: Script maestro dedicado exclusivamente a ejecutar cada simulación en MATLAB en segundo plano y exportar todas las gráficas a **300 DPI** dentro de `../informe/imagenes/` (`fig1_senales_dirac.png` hasta `fig6_antialiasing_sobremuestreo.png`).
- `maestro_nyquist.py`: Código maestro en **Python** (NumPy + Matplotlib) equivalente con todas las simulaciones de la presentación. Ejecuta `python maestro_nyquist.py --save` si deseas exportar también versiones Python en `../informe/imagenes/`.
- `top_block_grc.py`: Script generado para **GNU Radio Companion (GRC)** que implementa la cadena `Signal Source -> Throttle -> Keep 1 in N -> Low Pass Filter -> QT GUI Time/Frequency Sink`.
