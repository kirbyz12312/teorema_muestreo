%% =========================================================================
%  CODIGO MAESTRO EN MATLAB: TEOREMA DE MUESTREO DE NYQUIST-SHANNON
%  UNSA - Escuela Profesional de Ingenieria de Telecomunicaciones (EPIT)
%  Incluye todos los codigos de los Bloques 1 al 6 de la exposicion.
%  =========================================================================
clear; clc; close all;

%% ------------------------------------------------------------------------
%  BLOQUE 1: Senales Continuas vs. Discretas y Tren de Impulsos de Dirac
%  Expositor 1: Gutierrez Barrionuevo, Henry Andre
%  ------------------------------------------------------------------------
fprintf('=== Ejecutando Bloque 1: Senales y Tren de Impulsos ===\n');
t_cont = linspace(0, 1, 2000);
x_cont = 0.72 * sin(2*pi*1.8*t_cont + 0.4) + 0.25 * cos(2*pi*3.6*t_cont);

N1 = 14;
t_imp = linspace(0, 1, N1 + 1);
s_imp = ones(size(t_imp));
x_samp1 = 0.72 * sin(2*pi*1.8*t_imp + 0.4) + 0.25 * cos(2*pi*3.6*t_imp);

figure('Name', 'Bloque 1 - Tren de Impulsos de Dirac', 'Color', 'w');
subplot(3,1,1);
plot(t_cont, x_cont, 'b-', 'LineWidth', 1.8); grid on;
title('1) Senal analogica continua x(t)'); ylabel('Amplitud');

subplot(3,1,2);
stem(t_imp, s_imp, 'r^', 'filled', 'LineWidth', 1.3); grid on;
title('2) Tren de impulsos de Dirac s(t) = \Sigma \delta(t - nTs)'); ylabel('Peso');
ylim([0 1.3]);

subplot(3,1,3);
plot(t_cont, x_cont, 'b--', 'LineWidth', 1.0); hold on;
stem(t_imp, x_samp1, 'g', 'filled', 'LineWidth', 1.5); grid on;
title('3) Senal muestreada ideal xs(t) = x(t)\cdot s(t)');
xlabel('Tiempo [s]'); ylabel('Amplitud');

%% ------------------------------------------------------------------------
%  BLOQUE 2: Teorema de Muestreo y Condicion Fundamental (fs > 2*f0)
%  Expositor 2: Gutierrez Ccolqque, Franco Arturo
%  ------------------------------------------------------------------------
fprintf('=== Ejecutando Bloque 2: Condicion de Nyquist ===\n');
f0 = 10;                  % Frecuencia de la senal analogica (Hz)
fs_nyquist = 2 * f0;      % Tasa de Nyquist = 20 Hz
fs = 50;                  % Frecuencia de muestreo segura (fs > 2*f0)

t_b2 = 0:0.0005:0.3;      % Tiempo continuo de referencia
x_b2 = sin(2*pi*f0*t_b2);

Ts = 1/fs;
n_b2 = 0:floor(0.3/Ts);
t_samp = n_b2 * Ts;
x_samp = sin(2*pi*f0*t_samp);

% Caso limite critico fs = 2*f0 en cruces por cero
Ts_crit = 1/fs_nyquist;
t_crit = (0:floor(0.3/Ts_crit)) * Ts_crit;
x_crit = sin(2*pi*f0*t_crit);

figure('Name', 'Bloque 2 - Condicion Fundamental de Nyquist', 'Color', 'w');
subplot(2,1,1);
plot(t_b2, x_b2, 'b-', 'LineWidth', 1.8); hold on;
stem(t_samp, x_samp, 'r', 'filled', 'LineWidth', 1.4);
title(sprintf('Muestreo Seguro: f0 = %d Hz, fs = %d Hz (> 2*f0 = %d Hz)', f0, fs, fs_nyquist));
xlabel('Tiempo (s)'); ylabel('Amplitud');
legend('Senal continua x(t)', 'Muestras x[n]'); grid on;

subplot(2,1,2);
plot(t_b2, x_b2, 'b--', 'LineWidth', 1.3); hold on;
stem(t_crit, x_crit, 'm', 'filled', 'LineWidth', 1.6);
title(sprintf('Limite Critico: fs = 2*f0 = %d Hz (Ambiguedad en cruces por cero)', fs_nyquist));
xlabel('Tiempo (s)'); ylabel('Amplitud');
legend('x(t)', 'Muestras nulas en fase 0'); grid on;

%% ------------------------------------------------------------------------
%  BLOQUE 3: Interpretacion Espectral y Fenomeno del Aliasing (FFT)
%  Expositor 3: Quispe Flores, Benjamin Eduardo
%  ------------------------------------------------------------------------
fprintf('=== Ejecutando Bloque 3: FFT Multi-tono con Aliasing ===\n');
fs_b3 = 50;               % Frecuencia de Nyquist = 25 Hz
N_fft = 512;
t_b3 = (0:N_fft-1)/fs_b3;

% 10 Hz < 25 Hz (sin aliasing) | 42 Hz > 25 Hz -> f_alias = |42 - 50| = 8 Hz
x_b3 = 1.0*cos(2*pi*10*t_b3) + 0.8*cos(2*pi*42*t_b3);

X_fft = abs(fft(x_b3))/N_fft;
f_axis = (0:N_fft/2)*(fs_b3/N_fft);
P1 = X_fft(1:N_fft/2+1);
P1(2:end-1) = 2*P1(2:end-1);

figure('Name', 'Bloque 3 - Espectro FFT con Aliasing', 'Color', 'w');
stem(f_axis, P1, 'm', 'filled', 'LineWidth', 1.5); hold on;
xline(fs_b3/2, 'r--', 'LineWidth', 1.5);
title('Espectro FFT (fs = 50 Hz): Tono de 42 Hz aparece como alias en 8 Hz');
xlabel('Frecuencia (Hz)'); ylabel('Magnitud |X(f)|');
legend('Componentes FFT', 'Frecuencia de Nyquist (25 Hz)');
xlim([0 fs_b3/2 + 2]); grid on;

%% ------------------------------------------------------------------------
%  BLOQUE 4: Reconstruccion Ideal (Formula de Whittaker-Shannon)
%  Expositor 4: Quispe Yncarroque, Alex Cesar
%  ------------------------------------------------------------------------
fprintf('=== Ejecutando Bloque 4: Reconstruccion Whittaker-Shannon ===\n');
f0_b4 = 3; fs_b4 = 12; Ts_b4 = 1/fs_b4;
t_b4 = linspace(0, 0.6, 1200);
n_b4 = -10:15;
t_n = n_b4 * Ts_b4;
x_n = cos(2*pi*f0_b4*t_n) + 0.4*sin(2*pi*2*f0_b4*t_n);

[T_grid, N_grid] = ndgrid(t_b4, t_n);
SINC_mat = sinc_local((T_grid - N_grid) / Ts_b4);
x_rec = SINC_mat * x_n(:);
x_orig = cos(2*pi*f0_b4*t_b4) + 0.4*sin(2*pi*2*f0_b4*t_b4);

figure('Name', 'Bloque 4 - Reconstruccion Whittaker-Shannon', 'Color', 'w');
hold on;
for idx = 1:length(t_n)
    if t_n(idx) >= -0.05 && t_n(idx) <= 0.65
        pulso = x_n(idx) * sinc_local((t_b4 - t_n(idx))/Ts_b4);
        plot(t_b4, pulso, 'Color', [0.55 0.50 0.90 0.45], 'LineWidth', 1.0);
    end
end
plot(t_b4, x_orig, 'k--', 'LineWidth', 1.4);
plot(t_b4, x_rec, 'c-', 'LineWidth', 2.2);
stem(t_n, x_n, 'g', 'filled', 'LineWidth', 1.4);
xlim([0 0.6]); grid on;
title('Reconstruccion Ideal de Whittaker-Shannon mediante Pulsos Sinc');
xlabel('Tiempo [s]'); ylabel('Amplitud');
legend('Original x(t)', 'Reconstruida xr(t)', 'Muestras x[n]');

%% ------------------------------------------------------------------------
%  BLOQUE 5: Comparativa de los 4 Escenarios del Simulador Interactivo
%  Expositor 5: Uturunco Cuela, Zaul Francisco
%  ------------------------------------------------------------------------
fprintf('=== Ejecutando Bloque 5: 4 Escenarios del Simulador ===\n');
escenarios = [
    8,  28;  % Muestreo Optimo
    10, 20;  % Limite de Nyquist
    14, 18;  % Submuestreo (Aliasing: f_alias = 4 Hz)
    10, 10   % Efecto Estroboscopico (DC)
];
nombres_esc = {
    '1) Optimo (f0=8 Hz, fs=28 Hz)', ...
    '2) Limite Nyquist (f0=10 Hz, fs=20 Hz)', ...
    '3) Aliasing (f0=14 Hz, fs=18 Hz -> 4 Hz)', ...
    '4) Estroboscopico (f0=10 Hz, fs=10 Hz -> DC)'
};

t_sim = linspace(0, 0.5, 1000);
figure('Name', 'Bloque 5 - Escenarios del Simulador', 'Color', 'w');
for s = 1:4
    f0_s = escenarios(s, 1);
    fs_s = escenarios(s, 2);
    Ts_s = 1 / fs_s;
    n_s = -20:ceil(0.5/Ts_s)+20;
    tn_s = n_s * Ts_s;
    xn_s = cos(2*pi*f0_s*tn_s);

    [Tg, Ng] = ndgrid(t_sim, tn_s);
    xr_s = sinc_local((Tg - Ng)/Ts_s) * xn_s(:);
    x_true = cos(2*pi*f0_s*t_sim);

    subplot(2,2,s);
    plot(t_sim, x_true, 'b--', 'LineWidth', 1.1); hold on;
    plot(t_sim, xr_s, 'r-', 'LineWidth', 1.9);
    idx_vis = (tn_s >= 0) & (tn_s <= 0.5);
    stem(tn_s(idx_vis), xn_s(idx_vis), 'g', 'filled', 'MarkerSize', 5);
    title(nombres_esc{s}); xlabel('t [s]'); ylabel('Amplitud');
    ylim([-1.3 1.3]); grid on;
end

%% ------------------------------------------------------------------------
%  BLOQUE 6: Filtros Anti-Aliasing y Ventaja del Sobremuestreo
%  Expositor 6: Villalta Checalla, Gianluigi Jeremy
%  ------------------------------------------------------------------------
fprintf('=== Ejecutando Bloque 6: Filtros Anti-Aliasing y Sobremuestreo ===\n');
f_norm = linspace(0, 4.5, 1000); % Frecuencia normalizada f / B
H_ideal = double(f_norm <= 1.0);
H_tight = 1 ./ sqrt(1 + (f_norm / 1.12).^12); % Filtro exigente orden 6 (fs ~ 2.2B)
H_over  = 1 ./ sqrt(1 + (f_norm / 1.55).^5);  % Filtro relajado por sobremuestreo

figure('Name', 'Bloque 6 - Anti-Aliasing y Sobremuestreo', 'Color', 'w');
plot(f_norm, H_ideal, 'k--', 'LineWidth', 1.6); hold on;
plot(f_norm, H_tight, 'Color', [0.85 0.55 0.05], 'LineWidth', 2.0);
plot(f_norm, H_over,  'Color', [0.05 0.65 0.45], 'LineWidth', 2.2);
xline(1.0, 'c:', 'LineWidth', 1.4);
title('Comparativa de Filtros Anti-Aliasing: Ideal vs. Ajustado vs. Sobremuestreo');
xlabel('Frecuencia normalizada f / B'); ylabel('Magnitud |H(f)|');
legend('Ideal (Brick-wall)', 'Ajustado (fs \approx 2.2B)', 'Sobremuestreo (fs \gg 2B)', 'Ancho de banda B');
grid on; ylim([0 1.12]);

fprintf('=== Ejecucion completa finalizada sin errores ===\n');

%% Funcion auxiliar local sinc(u) = sin(pi*u)/(pi*u)
function y = sinc_local(u)
    y = ones(size(u));
    nz = abs(u) > 1e-9;
    y(nz) = sin(pi * u(nz)) ./ (pi * u(nz));
end
