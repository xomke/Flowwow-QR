import type { Options } from "qr-code-styling";
import logoColor5 from "../logo/Color=Color5.png";
import logoCoralOnPink from "../logo/Color=Coral on Pink.png";
import logoPinkOnPurpur from "../logo/Color=Pink on Purpur.svg";
import logoPurpurOnPink from "../logo/Color=Purpur on Pink.svg";

export type DotType =
  | "square"
  | "rounded"
  | "dots"
  | "classy"
  | "classy-rounded"
  | "extra-rounded";

export type BaseCornerSquareType = "square" | "dot" | "extra-rounded";
export type BaseCornerDotType = "square" | "dot";
export type CustomCornerSquareType =
  | "rounded-small"
  | "rounded-medium"
  | "rounded-large"
  | "leaf-left"
  | "leaf-right"
  | "soft-square"
  | "drop-square"
  | "drop-soft"
  | "drop-left"
  | "drop-left-soft"
  | "drop-up-soft"
  | "drop-corner"
  | "soft-corner";
export type CustomCornerDotType =
  | "soft-square"
  | "drop"
  | "drop-soft"
  | "drop-left"
  | "drop-left-soft"
  | "drop-up"
  | "drop-up-soft"
  | "drop-corner"
  | "leaf"
  | "heart"
  | "cluster";
export type CornerSquareType = BaseCornerSquareType | CustomCornerSquareType;
export type CornerDotType = BaseCornerDotType | CustomCornerDotType;
export type LogoMode = "library" | "uploaded" | "none";

export type LogoAsset = {
  id: string;
  name: string;
  src: string;
};

export type QrSettings = {
  url: string;
  presetId: string;
  foregroundColor: string;
  backgroundColor: string;
  transparentBackground: boolean;
  dotType: DotType;
  cornerSquareType: CornerSquareType;
  cornerDotType: CornerDotType;
  logoMode: LogoMode;
  logoId: string;
  logoDataUrl?: string;
  logoSize: number;
  logoMargin: number;
  exportSize: number;
};

export type BrandPreset = Pick<
  QrSettings,
  | "presetId"
  | "foregroundColor"
  | "backgroundColor"
  | "transparentBackground"
  | "dotType"
  | "cornerSquareType"
  | "cornerDotType"
  | "logoSize"
  | "logoMargin"
> & {
  name: string;
  accentColor: string;
};

export const STORAGE_KEY = "brand-qr-studio-settings-v2";
export const DEFAULT_LOGO_ID = "coral-on-pink";
export const QR_DATA_MAX_BYTES = 1200;

const ACTIVE_CORNER_SQUARE_TYPES: CornerSquareType[] = [
  "square",
  "rounded-medium",
  "rounded-large",
  "extra-rounded",
  "dot",
  "soft-corner",
  "drop-square",
  "drop-soft",
  "drop-left",
  "drop-left-soft",
  "leaf-left",
  "drop-up-soft",
];
const ACTIVE_CORNER_DOT_TYPES: CornerDotType[] = [
  "square",
  "dot",
  "soft-square",
  "drop",
  "drop-soft",
  "drop-left",
  "drop-left-soft",
  "drop-up",
  "drop-up-soft",
  "drop-corner",
  "heart",
  "cluster",
];

export const LOGO_ASSETS: LogoAsset[] = [
  {
    id: DEFAULT_LOGO_ID,
    name: "Коралл на розовом",
    src: logoCoralOnPink,
  },
  {
    id: "purpur-on-pink",
    name: "Пурпур на розовом",
    src: logoPurpurOnPink,
  },
  {
    id: "pink-on-purpur",
    name: "Розовый на пурпурном",
    src: logoPinkOnPurpur,
  },
  {
    id: "color-5",
    name: "Вариант 5",
    src: logoColor5,
  },
];

export const PRESETS: BrandPreset[] = [
  {
    presetId: "product-classic",
    name: "Классический",
    foregroundColor: "370B27",
    backgroundColor: "FFFFFF",
    transparentBackground: false,
    dotType: "square",
    cornerSquareType: "extra-rounded",
    cornerDotType: "dot",
    logoSize: 0.28,
    logoMargin: 10,
    accentColor: "#ff705f",
  },
  {
    presetId: "soft-signal",
    name: "Мягкий",
    foregroundColor: "370B27",
    backgroundColor: "FFFFFF",
    transparentBackground: false,
    dotType: "rounded",
    cornerSquareType: "extra-rounded",
    cornerDotType: "dot",
    logoSize: 0.3,
    logoMargin: 12,
    accentColor: "#2f8f83",
  },
  {
    presetId: "studio-ink",
    name: "Студийный",
    foregroundColor: "370B27",
    backgroundColor: "FFFFFF",
    transparentBackground: false,
    dotType: "classy-rounded",
    cornerSquareType: "extra-rounded",
    cornerDotType: "square",
    logoSize: 0.26,
    logoMargin: 8,
    accentColor: "#4776e6",
  },
];

export const DEFAULT_SETTINGS: QrSettings = {
  url: "https://example.com/product",
  presetId: PRESETS[0].presetId,
  foregroundColor: PRESETS[0].foregroundColor,
  backgroundColor: PRESETS[0].backgroundColor,
  transparentBackground: false,
  dotType: PRESETS[0].dotType,
  cornerSquareType: PRESETS[0].cornerSquareType,
  cornerDotType: PRESETS[0].cornerDotType,
  logoMode: "library",
  logoId: DEFAULT_LOGO_ID,
  logoSize: PRESETS[0].logoSize,
  logoMargin: PRESETS[0].logoMargin,
  exportSize: 1024,
};

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

export function isValidUrl(value: string): boolean {
  const normalized = normalizeUrl(value);
  if (!normalized) {
    return false;
  }

  try {
    const parsed = new URL(normalized);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getQrDataByteLength(value: string): number {
  return new TextEncoder().encode(normalizeUrl(value)).length;
}

export function isQrDataLengthValid(value: string): boolean {
  const normalized = normalizeUrl(value);
  return Boolean(normalized) && getQrDataByteLength(normalized) <= QR_DATA_MAX_BYTES;
}

export function getSafeQrData(value: string): string {
  const normalized = normalizeUrl(value);
  return normalized && isValidUrl(normalized) && isQrDataLengthValid(normalized) ? normalized : DEFAULT_SETTINGS.url;
}

export function applyPreset(settings: QrSettings, preset: BrandPreset): QrSettings {
  return {
    ...settings,
    presetId: preset.presetId,
    foregroundColor: preset.foregroundColor,
    backgroundColor: preset.backgroundColor,
    transparentBackground: preset.transparentBackground,
    dotType: preset.dotType,
    cornerSquareType: preset.cornerSquareType,
    cornerDotType: preset.cornerDotType,
    logoSize: preset.logoSize,
    logoMargin: preset.logoMargin,
  };
}

export function normalizeHexColor(value: string, fallback = "000000"): string {
  const normalized = value.replace(/#/g, "").replace(/[^0-9a-f]/gi, "").slice(0, 6).toUpperCase();
  return normalized || fallback;
}

export function isCompleteHexColor(value: string): boolean {
  return /^[0-9A-F]{6}$/i.test(normalizeHexColor(value, ""));
}

export function toCssColor(value: string, fallback = "000000"): string {
  const normalized = normalizeHexColor(value, fallback);
  return `#${isCompleteHexColor(normalized) ? normalized : fallback}`;
}

export function normalizeCornerSquareType(value: unknown): CornerSquareType {
  if (value === "leaf-right") {
    return "drop-square";
  }

  if (value === "drop-corner") {
    return "soft-corner";
  }

  if (value === "soft-square") {
    return "rounded-medium";
  }

  if (value === "rounded-small") {
    return "rounded-medium";
  }

  return ACTIVE_CORNER_SQUARE_TYPES.includes(value as CornerSquareType)
    ? (value as CornerSquareType)
    : DEFAULT_SETTINGS.cornerSquareType;
}

export function normalizeCornerDotType(value: unknown): CornerDotType {
  if (value === "leaf") {
    return "drop";
  }

  return ACTIVE_CORNER_DOT_TYPES.includes(value as CornerDotType)
    ? (value as CornerDotType)
    : DEFAULT_SETTINGS.cornerDotType;
}

export function getLogoImage(settings: QrSettings): string | undefined {
  if (settings.logoMode === "none") {
    return undefined;
  }

  if (settings.logoMode === "uploaded") {
    return settings.logoDataUrl;
  }

  return LOGO_ASSETS.find((logo) => logo.id === settings.logoId)?.src ?? LOGO_ASSETS[0].src;
}

export function mapCornerSquareType(type: CornerSquareType): BaseCornerSquareType {
  if (type === "square" || type === "dot" || type === "extra-rounded") {
    return type;
  }

  if (
    type === "leaf-left" ||
    type === "leaf-right" ||
    type === "drop-square" ||
    type === "drop-soft" ||
    type === "drop-left" ||
    type === "drop-left-soft" ||
    type === "drop-up-soft" ||
    type === "drop-corner" ||
    type === "soft-corner" ||
    type === "rounded-small" ||
    type === "rounded-medium" ||
    type === "rounded-large"
  ) {
    return "extra-rounded";
  }

  return "square";
}

export function mapCornerDotType(type: CornerDotType): BaseCornerDotType {
  if (type === "square" || type === "dot") {
    return type;
  }

  if (type === "soft-square") {
    return "square";
  }

  return "dot";
}

export function buildQrOptions(settings: QrSettings, size = settings.exportSize): Options {
  const logo = getLogoImage(settings);
  const foregroundColor = toCssColor(settings.foregroundColor, DEFAULT_SETTINGS.foregroundColor);
  const backgroundColor = settings.transparentBackground
    ? "transparent"
    : toCssColor(settings.backgroundColor, DEFAULT_SETTINGS.backgroundColor);

  return {
    width: size,
    height: size,
    type: "svg",
    data: getSafeQrData(settings.url),
    qrOptions: {
      errorCorrectionLevel: "H",
    },
    image: logo,
    margin: Math.round(size * 0.04),
    dotsOptions: {
      color: foregroundColor,
      type: settings.dotType,
      roundSize: true,
    },
    cornersSquareOptions: {
      color: foregroundColor,
      type: mapCornerSquareType(settings.cornerSquareType),
    },
    cornersDotOptions: {
      color: foregroundColor,
      type: mapCornerDotType(settings.cornerDotType),
    },
    backgroundOptions: {
      color: backgroundColor,
    },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: settings.logoSize,
      margin: settings.logoMargin,
      crossOrigin: "anonymous",
      saveAsBlob: true,
    },
  };
}

export function loadSettings(): QrSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }

    const parsed = JSON.parse(raw) as Omit<Partial<QrSettings>, "logoMode"> & {
      logoMode?: LogoMode | "default";
    };
    const loaded = {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
    const logoMode: LogoMode =
      parsed.logoMode === "default" ? "library" : (parsed.logoMode ?? DEFAULT_SETTINGS.logoMode);

    return {
      ...loaded,
      url: isValidUrl(loaded.url) && isQrDataLengthValid(loaded.url) ? loaded.url : DEFAULT_SETTINGS.url,
      foregroundColor: normalizeHexColor(loaded.foregroundColor, DEFAULT_SETTINGS.foregroundColor),
      backgroundColor: normalizeHexColor(loaded.backgroundColor, DEFAULT_SETTINGS.backgroundColor),
      transparentBackground: Boolean(loaded.transparentBackground),
      cornerSquareType: normalizeCornerSquareType(loaded.cornerSquareType),
      cornerDotType: normalizeCornerDotType(loaded.cornerDotType),
      logoMode,
      logoId: LOGO_ASSETS.some((logo) => logo.id === loaded.logoId) ? loaded.logoId : DEFAULT_LOGO_ID,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: QrSettings): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...settings,
      url: isValidUrl(settings.url) && isQrDataLengthValid(settings.url) ? settings.url : DEFAULT_SETTINGS.url,
    }),
  );
}
