import { useEffect, useMemo, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";
import {
  Download,
  ImagePlus,
  Link2,
  Sparkles,
} from "lucide-react";
import {
  DEFAULT_SETTINGS,
  DEFAULT_QR_URL,
  PRESETS,
  QrSettings,
  QR_DATA_MAX_BYTES,
  applyPreset,
  buildQrOptions,
  getPresetById,
  getPresetDefaultLogoId,
  getPresetLogos,
  getQrDataByteLength,
  isQrDataLengthValid,
  isValidUrl,
} from "./qrSettings";
import { createFinderShapeExtension } from "./qrExtensions";

export function App() {
  const [settings, setSettings] = useState<QrSettings>(DEFAULT_SETTINGS);
  const [previewSize, setPreviewSize] = useState(760);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const previewRenderIdRef = useRef(0);
  const urlIsEmpty = !settings.url.trim();
  const urlIsValid = urlIsEmpty || isValidUrl(settings.url);
  const urlLengthIsValid = isQrDataLengthValid(settings.url);
  const urlByteLength = getQrDataByteLength(settings.url);
  const urlCanGenerate = urlIsValid && urlLengthIsValid;
  const previewSettings = useDebouncedValue(settings, 120);
  const currentPreset = getPresetById(settings.presetId);
  const currentLogos = getPresetLogos(settings.presetId);

  const qrOptions = useMemo(() => buildQrOptions(previewSettings, previewSize), [previewSettings, previewSize]);
  const finderExtension = useMemo(() => createFinderShapeExtension(previewSettings), [previewSettings]);

  useEffect(() => {
    if (!previewRef.current) {
      return;
    }

    const updateSize = () => {
      if (!previewRef.current) {
        return;
      }

      const styles = window.getComputedStyle(previewRef.current);
      const horizontalPadding = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
      const size = Math.max(260, Math.round(previewRef.current.clientWidth - horizontalPadding));
      setPreviewSize(size);
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(previewRef.current);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!previewRef.current) {
      return;
    }

    const previewElement = previewRef.current;
    const renderId = previewRenderIdRef.current + 1;
    previewRenderIdRef.current = renderId;
    const qrCode = new QRCodeStyling(qrOptions);
    const buffer = document.createElement("div");
    let committed = false;
    let revealFrameId = 0;
    let maxWaitTimerId = 0;

    const commitPreview = () => {
      if (committed || previewRenderIdRef.current !== renderId) {
        return;
      }

      const renderedQr = buffer.querySelector<HTMLElement>("svg, canvas");
      if (!renderedQr) {
        return;
      }

      if (renderedQr.tagName.toLowerCase() === "svg" && !renderedQr.querySelector('rect[clip-path*="corners-square"]')) {
        return;
      }

      enhancePreviewSvg(buffer, finderExtension);

      committed = true;
      observer.disconnect();
      window.clearTimeout(maxWaitTimerId);

      const nextLayer = document.createElement("div");
      nextLayer.className = "qr-preview-layer";
      nextLayer.appendChild(renderedQr);

      const previousLayers = Array.from(previewElement.querySelectorAll<HTMLElement>(".qr-preview-layer"));
      previewElement.appendChild(nextLayer);

      revealFrameId = window.requestAnimationFrame(() => {
        if (previewRenderIdRef.current !== renderId) {
          nextLayer.remove();
          return;
        }

        nextLayer.classList.add("active");
        previousLayers.forEach((layer) => {
          layer.classList.remove("active");
          layer.classList.add("leaving");
        });

        window.setTimeout(() => {
          previousLayers.forEach((layer) => layer.remove());
        }, 260);
      });
    };

    const observer = new MutationObserver(commitPreview);
    observer.observe(buffer, { childList: true, subtree: true });
    maxWaitTimerId = window.setTimeout(() => {
      observer.disconnect();
      commitPreview();
    }, 3000);

    qrCode.append(buffer);
    const frameId = window.requestAnimationFrame(() => commitPreview());

    return () => {
      observer.disconnect();
      window.clearTimeout(maxWaitTimerId);
      window.cancelAnimationFrame(frameId);
      window.cancelAnimationFrame(revealFrameId);
    };
  }, [finderExtension, qrOptions]);

  function updateSettings(patch: Partial<QrSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function download(extension: "svg" | "png") {
    if (!urlCanGenerate) {
      return;
    }

    const qrCode = new QRCodeStyling(buildQrOptions(settings));
    qrCode.applyExtension(createFinderShapeExtension(settings));
    qrCode.download({
      name: "brand-qr",
      extension,
    });
  }

  return (
    <main className="app-shell">
      <section className="workspace" aria-label="Генератор брендовых QR-кодов">
        <div className="preview-pane">
          <div className="topbar">
            <div>
              <h1>Генератор QR-кодов</h1>
            </div>
          </div>

          <div className="qr-stage">
            <div
              className={settings.transparentBackground ? "qr-frame transparent" : "qr-frame"}
              ref={previewRef}
              aria-label="Предпросмотр QR-кода"
            />
          </div>
        </div>

        <aside className="control-pane" aria-label="Настройки QR-кода">
          <section className="control-section">
            <div className="section-title">
              <Link2 size={18} />
              <h2>Ссылка</h2>
            </div>
            <label className="field">
              <span>URL</span>
              <input
                className={urlCanGenerate ? "" : "input-error"}
                type="url"
                value={settings.url}
                onChange={(event) => updateSettings({ url: event.target.value })}
                placeholder={DEFAULT_QR_URL}
              />
            </label>
            {!urlIsEmpty && !urlIsValid && <p className="field-error">Добавьте корректную http/https ссылку.</p>}
            {!urlIsEmpty && urlIsValid && !urlLengthIsValid && (
              <p className="field-error">
                Ссылка слишком длинная для QR: {urlByteLength} из {QR_DATA_MAX_BYTES} байт. Сократите ссылку или
                используйте короткий редирект.
              </p>
            )}
            <p className="field-note">Для генерации красивого QR-кода рекомендуем использовать короткие ссылки.</p>
          </section>

          <section className="control-section">
            <div className="section-title">
              <Sparkles size={18} />
              <h2>Направление</h2>
            </div>
            <div className="preset-list">
              {PRESETS.map((preset) => (
                <button
                  className={preset.presetId === settings.presetId ? "preset-card active" : "preset-card"}
                  key={preset.presetId}
                  type="button"
                  onClick={() => setSettings((current) => applyPreset(current, preset))}
                >
                  <img
                    alt=""
                    className="preset-icon"
                    src={currentLogosByPreset[preset.presetId] ?? ""}
                  />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
            <label className="toggle-field">
              <input
                checked={settings.transparentBackground}
                type="checkbox"
                onChange={(event) => updateSettings({ transparentBackground: event.target.checked })}
              />
              <span>Прозрачный фон</span>
            </label>
          </section>

          <section className="control-section">
            <div className="section-title">
              <ImagePlus size={18} />
              <h2>Логотип</h2>
            </div>
            {currentLogos.length > 1 ? (
              <div className="logo-grid">
                {currentLogos.map((logo) => (
                  <button
                    className={
                      settings.logoMode === "library" && settings.logoId === logo.id ? "logo-card active" : "logo-card"
                    }
                    key={logo.id}
                    type="button"
                    aria-label={logo.name}
                    title={logo.name}
                    onClick={() => updateSettings({ logoMode: "library", logoId: logo.id })}
                  >
                    <img alt="" src={logo.src} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="single-logo">
                {currentLogos[0] ? <img alt="" src={currentLogos[0].src} /> : null}
                <span>{currentLogos[0]?.name ?? currentPreset.name}</span>
              </div>
            )}
            <label className="toggle-field">
              <input
                checked={settings.logoMode === "none"}
                type="checkbox"
                onChange={(event) => updateSettings({ logoMode: event.target.checked ? "none" : "library" })}
              />
              <span>Скрыть логотип</span>
            </label>
          </section>

          <section className="control-section">
            <div className="section-title">
              <Download size={18} />
              <h2>Экспорт</h2>
            </div>
            <RangeField
              label={`${settings.exportSize}px`}
              min={512}
              max={2048}
              step={128}
              value={settings.exportSize}
              onChange={(exportSize) => updateSettings({ exportSize })}
            />
            <div className="download-row export-download-row">
              <button className="primary-button" type="button" disabled={!urlCanGenerate} onClick={() => download("svg")}>
                <Download size={18} />
                Скачать SVG
              </button>
              <button className="secondary-button" type="button" disabled={!urlCanGenerate} onClick={() => download("png")}>
                <Download size={18} />
                Скачать PNG
              </button>
            </div>
          </section>
        </aside>
      </section>
    </main>
  );
}

const currentLogosByPreset = PRESETS.reduce<Record<string, string>>((logos, preset) => {
  const logo = getPresetLogos(preset.presetId).find((item) => item.id === getPresetDefaultLogoId(preset));
  if (logo) {
    logos[preset.presetId] = logo.src;
  }

  return logos;
}, {});

function RangeField({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedValue(value), delayMs);
    return () => window.clearTimeout(timeoutId);
  }, [delayMs, value]);

  return debouncedValue;
}

function enhancePreviewSvg(container: HTMLDivElement, finderExtension: ReturnType<typeof createFinderShapeExtension>) {
  const svg = container.querySelector<SVGElement>("svg");
  if (!svg) {
    return;
  }

  svg.setAttribute("shape-rendering", "crispEdges");
  svg.querySelectorAll("clipPath rect").forEach((rect) => {
    rect.setAttribute("shape-rendering", "crispEdges");
  });

  finderExtension(svg, {});
}
