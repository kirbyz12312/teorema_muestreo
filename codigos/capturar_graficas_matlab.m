%% =========================================================================
%  SCRIPT MAESTRO DE CAPTURA DE GRAFICAS EN MATLAB (300 DPI -> informe/imagenes)
%  Genera y guarda automaticamente todas las figuras PNG requeridas por el
%  informe LaTeX en Overleaf (informe/main.tex).
%  =========================================================================
clear; clc; close all;

scriptDir = fileparts(mfilename('fullpath'));
outDir = fullfile(scriptDir, '..', 'informe', 'imagenes');
if ~exist(outDir, 'dir')
    mkdir(outDir);
end
fprintf('Guardando capturas en: %s\n', outDir);

%% 1. FIGURA 1 (Bloque 1): Senales Continuas, Tren de Impulsos de Dirac y Espectro
fig1 = figure('Visible', 'off', 'Color', 'w', 'Position', [100 100 1050 680]);
t_c = linspace(0, 1, 2000);
x_c = 0.72*sin(2*pi*1.8*t_c + 0.4) + 0.25*cos(2*pi*3.6*t_c);
N1 = 14;
t_i = linspace(0, 1, N1 + 1);
x_s = 0.72*sin(2*pi*1.8*t_i + 0.4) + 0.25*cos(2*pi*3.6*t_i);

subplot(3,1,1);
plot(t_c, x_c, 'Color', [0.02 0.45 0.78], 'LineWidth', 2.0); grid on;
title('1. Senal analogica continua de banda limitada x(t)', 'FontWeight', 'bold');
ylabel('Amplitud');

subplot(3,1,2);
stem(t_i, ones(size(t_i)), 'Color', [0.85 0.45 0.05], 'MarkerFaceColor', [0.85 0.45 0.05], 'LineWidth', 1.6); grid on;
title('2. Tren de impulsos de Dirac s(t) = \Sigma \delta(t - nTs)', 'FontWeight', 'bold');
ylabel('Impulso'); ylim([0 1.3]);

subplot(3,1,3);
plot(t_c, x_c, '--', 'Color', [0.45 0.55 0.65], 'LineWidth', 1.2); hold on;
stem(t_i, x_s, 'Color', [0.05 0.60 0.40], 'MarkerFaceColor', [0.05 0.60 0.40], 'LineWidth', 1.6); grid on;
title('3. Senal muestreada ideal x_s(t) = x(t)\cdot s(t)', 'FontWeight', 'bold');
xlabel('Tiempo normalizado [s]'); ylabel('Amplitud');
saveFigurePng(fig1, fullfile(outDir, 'fig1_senales_dirac.png'));

%% 2. FIGURA 2 (Bloque 2): Condicion Fundamental fs > 2*f0 vs Limite Critico
fig2 = figure('Visible', 'off', 'Color', 'w', 'Position', [100 100 1050 620]);
f0 = 10; fs_nyq = 2*f0; fs_ok = 50;
t_b2 = 0:0.0005:0.3;
x_b2 = sin(2*pi*f0*t_b2);
t_s1 = 0:(1/fs_ok):0.3; x_s1 = sin(2*pi*f0*t_s1);
t_s2 = 0:(1/fs_nyq):0.3; x_s2 = sin(2*pi*f0*t_s2);

subplot(2,1,1);
plot(t_b2, x_b2, 'Color', [0.02 0.45 0.78], 'LineWidth', 1.9); hold on;
stem(t_s1, x_s1, 'Color', [0.05 0.60 0.40], 'MarkerFaceColor', [0.05 0.60 0.40], 'LineWidth', 1.5);
grid on; title('Muestreo Seguro: f_0 = 10 Hz, f_s = 50 Hz (f_s > 2f_0)', 'FontWeight', 'bold');
ylabel('Amplitud'); legend('x(t) continua', 'Muestras x[n]', 'Location', 'northeast');

subplot(2,1,2);
plot(t_b2, x_b2, '--', 'Color', [0.35 0.50 0.75], 'LineWidth', 1.4); hold on;
stem(t_s2, x_s2, 'Color', [0.85 0.40 0.05], 'MarkerFaceColor', [0.85 0.40 0.05], 'LineWidth', 1.7);
grid on; title('Limite Critico: f_s = 2f_0 = 20 Hz (Muestreo en cruces por cero)', 'FontWeight', 'bold');
xlabel('Tiempo [s]'); ylabel('Amplitud');
legend('x(t) continua', 'Muestras criticas x[n]=0', 'Location', 'northeast');
saveFigurePng(fig2, fullfile(outDir, 'fig2_nyquist_condicion.png'));

%% 3. FIGURA 3 (Bloque 3): Espectro FFT Multi-tono con Aliasing
fig3 = figure('Visible', 'off', 'Color', 'w', 'Position', [100 100 1050 560]);
fs_b3 = 50; N_fft = 512;
t_b3 = (0:N_fft-1)/fs_b3;
x_b3 = 1.0*cos(2*pi*10*t_b3) + 0.8*cos(2*pi*42*t_b3);
X_fft = abs(fft(x_b3))/N_fft;
f_ax = (0:N_fft/2)*(fs_b3/N_fft);
P1 = X_fft(1:N_fft/2+1); P1(2:end-1) = 2*P1(2:end-1);

stem(f_ax, P1, 'Color', [0.48 0.18 0.78], 'MarkerFaceColor', [0.48 0.18 0.78], 'LineWidth', 1.7); hold on;
xline(fs_b3/2, 'r--', 'LineWidth', 1.8);
text(8.4, 0.86, 'Alias de 42 Hz \rightarrow 8 Hz', 'Color', [0.80 0.10 0.20], 'FontWeight', 'bold');
text(10.4, 1.02, 'Tono real: 10 Hz', 'Color', [0.05 0.45 0.75], 'FontWeight', 'bold');
grid on; xlim([0 fs_b3/2 + 2]); ylim([0 1.2]);
title('Analisis FFT Multi-tono (f_s = 50 Hz): Fenomeno de Aliasing (42 Hz \rightarrow 8 Hz)', 'FontWeight', 'bold');
xlabel('Frecuencia [Hz]'); ylabel('Magnitud |X(f)|');
legend('Espectro discreto FFT', 'Frecuencia de Nyquist (25 Hz)', 'Location', 'northeast');
saveFigurePng(fig3, fullfile(outDir, 'fig3_aliasing_fft.png'));

%% 4. FIGURA 4 (Bloque 4): Reconstruccion Ideal Whittaker-Shannon (Superposicion Sinc)
fig4 = figure('Visible', 'off', 'Color', 'w', 'Position', [100 100 1050 560]);
f0_b4 = 3; fs_b4 = 12; Ts_b4 = 1/fs_b4;
t_b4 = linspace(0, 0.6, 1200);
n_b4 = -10:15; t_n = n_b4 * Ts_b4;
x_n = cos(2*pi*f0_b4*t_n) + 0.4*sin(2*pi*2*f0_b4*t_n);
[Tg4, Ng4] = ndgrid(t_b4, t_n);
x_rec = sinc_local((Tg4 - Ng4)/Ts_b4) * x_n(:);
x_orig = cos(2*pi*f0_b4*t_b4) + 0.4*sin(2*pi*2*f0_b4*t_b4);

hold on;
for idx = 1:length(t_n)
    if t_n(idx) >= 0 && t_n(idx) <= 0.6
        pulso = x_n(idx) * sinc_local((t_b4 - t_n(idx))/Ts_b4);
        plot(t_b4, pulso, 'Color', [0.50 0.45 0.88 0.45], 'LineWidth', 1.1);
    end
end
p1 = plot(t_b4, x_orig, 'k--', 'LineWidth', 1.6);
p2 = plot(t_b4, x_rec, 'Color', [0.02 0.55 0.82], 'LineWidth', 2.4);
p3 = stem(t_n, x_n, 'Color', [0.05 0.62 0.42], 'MarkerFaceColor', [0.05 0.62 0.42], 'LineWidth', 1.5);
xlim([0 0.6]); grid on;
title('Reconstruccion Ideal de Whittaker-Shannon: Superposicion de Pulsos Sinc', 'FontWeight', 'bold');
xlabel('Tiempo [s]'); ylabel('Amplitud');
legend([p1 p2 p3], {'Original x(t)', 'Reconstruida x_r(t)', 'Muestras x[n]'}, 'Location', 'northeast');
saveFigurePng(fig4, fullfile(outDir, 'fig4_whittaker_shannon.png'));

%% 5. FIGURA 5 (Bloque 5): 4 Escenarios del Simulador Interactivo
fig5 = figure('Visible', 'off', 'Color', 'w', 'Position', [100 100 1120 680]);
esc = [8, 28; 10, 20; 14, 18; 10, 10];
titulos = {
    '1) Muestreo Optimo (f_0=8 Hz, f_s=28 Hz)', ...
    '2) Limite de Nyquist (f_0=10 Hz, f_s=20 Hz)', ...
    '3) Submuestreo / Aliasing (f_0=14, f_s=18 \rightarrow 4 Hz)', ...
    '4) Efecto Estroboscopico (f_0=10, f_s=10 \rightarrow DC)'
};
t_sim = linspace(0, 0.5, 1000);
for s = 1:4
    f0_s = esc(s, 1); fs_s = esc(s, 2); Ts_s = 1/fs_s;
    tn_s = (-20:ceil(0.5/Ts_s)+20) * Ts_s;
    xn_s = cos(2*pi*f0_s*tn_s);
    [Tgs, Ngs] = ndgrid(t_sim, tn_s);
    xr_s = sinc_local((Tgs - Ngs)/Ts_s) * xn_s(:);
    x_tr = cos(2*pi*f0_s*t_sim);

    subplot(2,2,s);
    plot(t_sim, x_tr, '--', 'Color', [0.25 0.55 0.85], 'LineWidth', 1.2); hold on;
    plot(t_sim, xr_s, 'Color', [0.85 0.18 0.28], 'LineWidth', 2.0);
    vis = (tn_s >= 0) & (tn_s <= 0.5);
    stem(tn_s(vis), xn_s(vis), 'Color', [0.05 0.62 0.42], 'MarkerFaceColor', [0.05 0.62 0.42], 'MarkerSize', 4.5);
    title(titulos{s}, 'FontWeight', 'bold'); xlabel('t [s]'); ylabel('Amplitud');
    ylim([-1.3 1.3]); grid on;
    if s == 1
        legend('Original x(t)', 'Reconstruida x_r(t)', 'Muestras x[n]', 'Location', 'northeast');
    end
end
saveFigurePng(fig5, fullfile(outDir, 'fig5_escenarios_simulador.png'));

%% 6. FIGURA 6 (Bloque 6): Filtros Anti-Aliasing y Sobremuestreo
fig6 = figure('Visible', 'off', 'Color', 'w', 'Position', [100 100 1050 540]);
fn = linspace(0, 4.5, 1000);
H_id = double(fn <= 1.0);
H_ti = 1 ./ sqrt(1 + (fn / 1.12).^12);
H_ov = 1 ./ sqrt(1 + (fn / 1.55).^5);

plot(fn, H_id, 'k--', 'LineWidth', 1.8); hold on;
plot(fn, H_ti, 'Color', [0.88 0.52 0.05], 'LineWidth', 2.2);
plot(fn, H_ov, 'Color', [0.05 0.62 0.42], 'LineWidth', 2.4);
xline(1.0, ':', 'Color', [0.02 0.55 0.82], 'LineWidth', 1.6);
grid on; ylim([0 1.12]);
title('Filtros Anti-Aliasing: Ideal Brick-Wall vs. Ajustado vs. Sobremuestreo', 'FontWeight', 'bold');
xlabel('Frecuencia normalizada (f / B)'); ylabel('Magnitud |H(f)|');
legend('Filtro Ideal (Brick-wall)', 'Filtro Ajustado (f_s \approx 2.2B)', 'Filtro con Sobremuestreo (f_s \gg 2B)', 'Banda Base B', 'Location', 'northeast');
saveFigurePng(fig6, fullfile(outDir, 'fig6_antialiasing_sobremuestreo.png'));

fprintf('Todas las capturas han sido generadas exitosamente en %s.\n', outDir);

%% Funciones auxiliares
function saveFigurePng(figHandle, filepath)
    if exist('exportgraphics', 'file')
        exportgraphics(figHandle, filepath, 'Resolution', 300);
    else
        print(figHandle, filepath, '-dpng', '-r300');
    end
    close(figHandle);
    fprintf('  -> Guardada: %s\n', filepath);
end

function y = sinc_local(u)
    y = ones(size(u));
    nz = abs(u) > 1e-9;
    y(nz) = sin(pi * u(nz)) ./ (pi * u(nz));
end
