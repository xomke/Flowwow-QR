import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";
import {
  Download,
  ImagePlus,
  Link2,
  Palette,
  RotateCcw,
  Shapes,
} from "lucide-react";
import {
  CornerDotType,
  CornerSquareType,
  DEFAULT_SETTINGS,
  DotType,
  LOGO_ASSETS,
  QrSettings,
  QR_DATA_MAX_BYTES,
  buildQrOptions,
  getQrDataByteLength,
  isQrDataLengthValid,
  isValidUrl,
  loadSettings,
  normalizeHexColor,
  saveSettings,
} from "./qrSettings";
import {
  cornerDotShapePath,
  cornerSquareRingPath,
  createFinderShapeExtension,
  dropShapePath,
  heartShapePath,
  leafPath,
} from "./qrExtensions";

const DOT_TYPES: Array<{ value: DotType; label: string }> = [
  { value: "square", label: "Квадрат" },
  { value: "rounded", label: "Скругленные" },
  { value: "dots", label: "Точки" },
  { value: "classy", label: "Классика" },
  { value: "classy-rounded", label: "Классика скругленная" },
  { value: "extra-rounded", label: "Очень скругленные" },
];

const CORNER_SQUARE_TYPES: Array<{ value: CornerSquareType; label: string }> = [
  { value: "square", label: "Квадрат" },
  { value: "rounded-medium", label: "Скругление M" },
  { value: "rounded-large", label: "Скругление L" },
  { value: "extra-rounded", label: "Скругление XL" },
  { value: "dot", label: "Круг" },
  { value: "soft-corner", label: "Скругленный угол" },
  { value: "drop-square", label: "Капля" },
  { value: "drop-soft", label: "Мягкая капля" },
  { value: "drop-left", label: "Зеркальная капля" },
  { value: "drop-left-soft", label: "Мягкая зеркальная капля" },
  { value: "leaf-left", label: "Вертикальная капля" },
  { value: "drop-up-soft", label: "Мягкая вертикальная капля" },
];

const CORNER_DOT_TYPES: Array<{ value: CornerDotType; label: string }> = [
  { value: "square", label: "Квадрат" },
  { value: "dot", label: "Круг" },
  { value: "soft-square", label: "Мягкий квадрат" },
  { value: "drop", label: "Капля" },
  { value: "drop-soft", label: "Мягкая капля" },
  { value: "drop-left", label: "Зеркальная капля" },
  { value: "drop-left-soft", label: "Мягкая зеркальная капля" },
  { value: "drop-up", label: "Вертикальная капля" },
  { value: "drop-up-soft", label: "Мягкая вертикальная капля" },
  { value: "drop-corner", label: "Угловая капля" },
  { value: "heart", label: "Сердце" },
  { value: "cluster", label: "Кластер" },
];

export function App() {
  const [settings, setSettings] = useState<QrSettings>(() => loadSettings());
  const [previewSize, setPreviewSize] = useState(760);
  const [uploadName, setUploadName] = useState("Файл не выбран");
  const previewRef = useRef<HTMLDivElement | null>(null);
  const previewRenderIdRef = useRef(0);
  const urlIsValid = isValidUrl(settings.url);
  const urlLengthIsValid = isQrDataLengthValid(settings.url);
  const urlByteLength = getQrDataByteLength(settings.url);
  const urlCanGenerate = urlIsValid && urlLengthIsValid;
  const previewSettings = useDebouncedValue(settings, 120);

  const qrOptions = useMemo(() => buildQrOptions(previewSettings, previewSize), [previewSettings, previewSize]);
  const finderExtension = useMemo(() => createFinderShapeExtension(previewSettings), [previewSettings]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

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

      enhancePreviewSvg(buffer, finderExtension, previewSettings.dotType);

      committed = true;
      observer.disconnect();
      window.clearTimeout(maxWaitTimerId);

      const nextLayer = document.createElement("div");
      nextLayer.className = "qr-preview-layer";
      nextLayer.dataset.dotType = previewSettings.dotType;
      nextLayer.dataset.cornerSquareType = previewSettings.cornerSquareType;
      nextLayer.dataset.cornerDotType = previewSettings.cornerDotType;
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
  }, [finderExtension, previewSettings.dotType, qrOptions]);

  function updateSettings(patch: Partial<QrSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      updateSettings({
        logoMode: "uploaded",
        logoDataUrl: String(reader.result),
      });
      setUploadName(file.name);
    };
    reader.readAsDataURL(file);
  }

  function resetSettings() {
    setSettings(DEFAULT_SETTINGS);
    setUploadName("Файл не выбран");
  }

  function download(extension: "svg" | "png") {
    if (!urlCanGenerate) {
      return;
    }

    const qrCode = new QRCodeStyling(buildQrOptions(settings));
    const customFinderExtension = createFinderShapeExtension(settings);
    if (customFinderExtension) {
      qrCode.applyExtension(customFinderExtension);
    }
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
            <button className="icon-button" type="button" onClick={resetSettings} title="Сбросить настройки">
              <RotateCcw size={18} />
            </button>
          </div>

          <div className="qr-stage">
            <div
              className={settings.transparentBackground ? "qr-frame transparent" : "qr-frame"}
              ref={previewRef}
              aria-label="Предпросмотр QR-кода"
            />
          </div>

          <div className="download-row">
            <button className="primary-button" type="button" disabled={!urlCanGenerate} onClick={() => download("svg")}>
              <Download size={18} />
              Скачать SVG
            </button>
            <button className="secondary-button" type="button" disabled={!urlCanGenerate} onClick={() => download("png")}>
              <Download size={18} />
              Скачать PNG
            </button>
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
                placeholder="https://example.com"
              />
            </label>
            {!urlIsValid && <p className="field-error">Добавьте корректную http/https ссылку.</p>}
            {urlIsValid && !urlLengthIsValid && (
              <p className="field-error">
                Ссылка слишком длинная для QR: {urlByteLength} из {QR_DATA_MAX_BYTES} байт. Сократите ссылку или
                используйте короткий редирект.
              </p>
            )}
          </section>

          <section className="control-section">
            <div className="section-title">
              <Palette size={18} />
              <h2>Цвет</h2>
            </div>
            <div className="two-column">
              <ColorField
                label="QR"
                value={settings.foregroundColor}
                onChange={(foregroundColor) => updateSettings({ foregroundColor })}
              />
              <ColorField
                label="Фон"
                value={settings.backgroundColor}
                disabled={settings.transparentBackground}
                onChange={(backgroundColor) => updateSettings({ backgroundColor })}
              />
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
              <Shapes size={18} />
              <h2>Форма</h2>
            </div>
            <ShapePicker
              label="Узор"
              value={settings.dotType}
              options={DOT_TYPES}
              kind="dot"
              onChange={(dotType) => updateSettings({ dotType })}
            />
            <ShapePicker
              label="Углы"
              value={settings.cornerSquareType}
              options={CORNER_SQUARE_TYPES}
              kind="corner"
              onChange={(cornerSquareType) => updateSettings({ cornerSquareType })}
            />
            <ShapePicker
              label="Центры углов"
              value={settings.cornerDotType}
              options={CORNER_DOT_TYPES}
              kind="center"
              onChange={(cornerDotType) => updateSettings({ cornerDotType })}
            />
          </section>

          <section className="control-section">
            <div className="section-title">
              <ImagePlus size={18} />
              <h2>Логотип</h2>
            </div>
            <div className="logo-grid">
              {LOGO_ASSETS.map((logo) => (
                <button
                  className={settings.logoMode === "library" && settings.logoId === logo.id ? "logo-card active" : "logo-card"}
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
            <div className="segmented">
              <button
                className={settings.logoMode === "uploaded" ? "active" : ""}
                type="button"
                onClick={() => updateSettings({ logoMode: "uploaded" })}
              >
                Свой файл
              </button>
              <button
                className={settings.logoMode === "none" ? "active" : ""}
                type="button"
                onClick={() => updateSettings({ logoMode: "none" })}
              >
                Без логотипа
              </button>
            </div>
            <label className="upload-button">
              <ImagePlus size={18} />
              <span>{uploadName}</span>
              <input accept="image/svg+xml,image/png,image/jpeg,image/webp" type="file" onChange={handleLogoUpload} />
            </label>
            <div className="two-column">
              <RangeField
                label="Размер"
                min={0.16}
                max={0.42}
                step={0.01}
                value={settings.logoSize}
                onChange={(logoSize) => updateSettings({ logoSize })}
              />
              <RangeField
                label="Отступ"
                min={0}
                max={24}
                step={1}
                value={settings.logoMargin}
                onChange={(logoMargin) => updateSettings({ logoMargin })}
              />
            </div>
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
          </section>
        </aside>
      </section>
    </main>
  );
}

function ColorField({
  label,
  value,
  disabled = false,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="field color-field">
      <span>{label}</span>
      <input
        disabled={disabled}
        inputMode="text"
        maxLength={6}
        pattern="[0-9a-fA-F]{6}"
        placeholder="370B27"
        type="text"
        value={value}
        onChange={(event) => onChange(normalizeHexColor(event.target.value, ""))}
      />
    </label>
  );
}

function ShapePicker<T extends string>({
  label,
  value,
  options,
  kind,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  kind: "dot" | "corner" | "center";
  onChange: (value: T) => void;
}) {
  return (
    <div className="shape-picker">
      <p>{label}</p>
      <div className="shape-grid">
        {options.map((option) => (
          <button
            className={option.value === value ? "shape-card active" : "shape-card"}
            key={option.value}
            type="button"
            aria-label={option.label}
            onClick={() => onChange(option.value)}
            aria-pressed={option.value === value}
            title={option.label}
          >
            <ShapePreview kind={kind} type={option.value} />
          </button>
        ))}
      </div>
    </div>
  );
}

function ShapePreview({ kind, type }: { kind: "dot" | "corner" | "center"; type: string }) {
  if (kind === "dot") {
    return (
      <svg className="shape-preview dot-shape-preview" viewBox="0 0 64 64" aria-hidden="true">
        <DotPreview type={type} x={32} y={32} />
      </svg>
    );
  }

  return (
    <svg className="shape-preview" viewBox="0 0 64 64" aria-hidden="true">
      {kind === "corner" ? <CornerPreview type={type} /> : <CenterPreview type={type} />}
    </svg>
  );
}

function DotPreview({ type, x, y }: { type: string; x: number; y: number }) {
  const size = 22;
  const half = size / 2;

  if (type === "dots") {
    return <circle cx={x} cy={y} r="9" />;
  }

  if (type === "rounded") {
    return <rect x={x - half} y={y - half} width={size} height={size} rx="6" />;
  }

  if (type === "extra-rounded") {
    return <rect x={x - half} y={y - half} width={size} height={size} rx="11" />;
  }

  if (type === "classy") {
    return <path d={`M ${x - half} ${y - half} H ${x + half} V ${y + half} H ${x - 2} V ${y + 2} H ${x - half} Z`} />;
  }

  if (type === "classy-rounded") {
    return (
      <path
        d={`M ${x - half} ${y - half} H ${x + half} V ${y + half} H ${x - 3} Q ${x - half} ${
          y + half
        } ${x - half} ${y + 3} Z`}
      />
    );
  }

  return <rect x={x - half} y={y - half} width={size} height={size} />;
}

function CornerPreview({ type }: { type: string }) {
  if (type === "square") {
    return <path d="M 10 10 H 54 V 54 H 10 Z M 20 20 V 44 H 44 V 20 Z" fillRule="evenodd" />;
  }

  if (type === "dot") {
    return (
      <path
        d="M 32 7 A 25 25 0 1 1 31.99 7 M 32 17 A 15 15 0 1 0 32.01 17"
        fillRule="evenodd"
      />
    );
  }

  if (type === "extra-rounded") {
    return <path d={roundedCornerRingPath(10, 10, 44, 17, 10)} fillRule="evenodd" />;
  }

  if (
    type === "leaf-left" ||
    type === "leaf-right" ||
    type === "soft-square" ||
    type === "rounded-small" ||
    type === "rounded-medium" ||
    type === "rounded-large" ||
    type === "drop-square" ||
    type === "drop-soft" ||
    type === "drop-left" ||
    type === "drop-left-soft" ||
    type === "drop-up-soft" ||
    type === "drop-corner" ||
    type === "soft-corner"
  ) {
    return <path d={cornerSquareRingPath(type, 8, 8, 48)} fillRule="evenodd" />;
  }

  return <path d="M 10 10 H 54 V 54 H 10 Z M 20 20 V 44 H 44 V 20 Z" fillRule="evenodd" />;
}

function roundedCornerRingPath(x: number, y: number, size: number, radius: number, strokeWidth: number) {
  const inset = strokeWidth;
  const outer = roundedRectPreviewPath(x, y, size, size, radius);
  const inner = roundedRectPreviewPath(
    x + inset,
    y + inset,
    size - inset * 2,
    size - inset * 2,
    Math.max(0, radius - inset),
  );

  return `${outer} ${inner}`;
}

function roundedRectPreviewPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  return `M ${x + r} ${y} H ${x + width - r} Q ${x + width} ${y} ${x + width} ${y + r} V ${
    y + height - r
  } Q ${x + width} ${y + height} ${x + width - r} ${y + height} H ${x + r} Q ${x} ${
    y + height
  } ${x} ${y + height - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
}

function CenterPreview({ type }: { type: string }) {
  if (type === "dot") {
    return <circle cx="32" cy="32" r="16" />;
  }

  if (type === "soft-square") {
    return <rect x="18" y="18" width="28" height="28" rx="8" />;
  }

  if (type === "drop") {
    return <path d={dropShapePath(17, 17, 30)} />;
  }

  if (type === "leaf") {
    return <path d={leafPath(17, 17, 30, "right")} />;
  }

  if (type === "heart") {
    return <path d={heartShapePath(17, 17, 30)} />;
  }

  if (
    type === "drop-left" ||
    type === "drop-soft" ||
    type === "drop-left-soft" ||
    type === "drop-up" ||
    type === "drop-up-soft" ||
    type === "drop-corner" ||
    type === "cluster"
  ) {
    return <path d={cornerDotShapePath(type, 17, 17, 30)} />;
  }

  return <rect x="18" y="18" width="28" height="28" />;
}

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

function enhancePreviewSvg(
  container: HTMLDivElement,
  finderExtension: ReturnType<typeof createFinderShapeExtension>,
  dotType: DotType,
) {
  const svg = container.querySelector<SVGElement>("svg");
  if (!svg) {
    return;
  }

  svg.setAttribute("shape-rendering", dotType === "square" ? "crispEdges" : "geometricPrecision");
  svg.querySelectorAll("clipPath rect").forEach((rect) => {
    rect.setAttribute("shape-rendering", "crispEdges");
  });

  finderExtension?.(svg, {});
}
