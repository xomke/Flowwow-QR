import type { Options } from "qr-code-styling";

export type LogoMode = "library" | "none";

export type LogoAsset = {
  id: string;
  name: string;
  src: string;
  presetId: string;
};

export type QrSettings = {
  url: string;
  presetId: string;
  foregroundColor: string;
  backgroundColor: string;
  transparentBackground: boolean;
  logoMode: LogoMode;
  logoId: string;
  logoSize: number;
  logoMargin: number;
  exportSize: number;
};

export type BrandPreset = Pick<
  QrSettings,
  "presetId" | "foregroundColor" | "backgroundColor" | "transparentBackground" | "logoSize" | "logoMargin"
> & {
  name: string;
  accentColor: string;
  logoIds: string[];
};

type LogoModuleMap = Record<string, string>;

export const QR_DATA_MAX_BYTES = 1200;
export const DEFAULT_QR_URL = "https://flowwow.com/";
export const BRAND_LOGO_SIZE = 0.34;
export const BRAND_LOGO_MARGIN = 10;

const logoModules = import.meta.glob("../logo/**/*.{png,svg,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
  query: "?url",
}) as LogoModuleMap;

const PRESET_META = [
  {
    presetId: "main",
    folder: "main",
    name: "Флаувау",
    foregroundColor: "370B27",
    backgroundColor: "FFFFFF",
    transparentBackground: false,
    logoSize: BRAND_LOGO_SIZE,
    logoMargin: BRAND_LOGO_MARGIN,
    accentColor: "#ff705f",
  },
  {
    presetId: "school",
    folder: "School",
    name: "Школа",
    foregroundColor: "370B27",
    backgroundColor: "FFFFFF",
    transparentBackground: false,
    logoSize: BRAND_LOGO_SIZE,
    logoMargin: BRAND_LOGO_MARGIN,
    accentColor: "#7b61ff",
  },
  {
    presetId: "couriers",
    folder: "Couriers",
    name: "Курьеры",
    foregroundColor: "370B27",
    backgroundColor: "FFFFFF",
    transparentBackground: false,
    logoSize: BRAND_LOGO_SIZE,
    logoMargin: BRAND_LOGO_MARGIN,
    accentColor: "#2f8f83",
  },
  {
    presetId: "seller",
    folder: "Seller",
    name: "Селлер",
    foregroundColor: "370B27",
    backgroundColor: "FFFFFF",
    transparentBackground: false,
    logoSize: BRAND_LOGO_SIZE,
    logoMargin: BRAND_LOGO_MARGIN,
    accentColor: "#4776e6",
  },
] as const;

export const LOGO_ASSETS: LogoAsset[] = Object.entries(logoModules)
  .map(([path, src]) => {
    const match = path.match(/^\.\.\/logo\/([^/]+)\/(.+)$/);
    const folder = match?.[1] ?? "main";
    const fileName = match?.[2] ?? path.split("/").pop() ?? path;
    const preset = PRESET_META.find((item) => item.folder === folder) ?? PRESET_META[0];

    return {
      id: `${preset.presetId}-${slugify(fileName)}`,
      name: humanizeLogoName(fileName),
      src,
      presetId: preset.presetId,
    };
  })
  .sort((first, second) => getLogoSortRank(first).localeCompare(getLogoSortRank(second)));

export const PRESETS: BrandPreset[] = PRESET_META.map((preset) => ({
  ...preset,
  logoIds: LOGO_ASSETS.filter((logo) => logo.presetId === preset.presetId).map((logo) => logo.id),
}));

export const DEFAULT_LOGO_ID = PRESETS[0].logoIds[0] ?? LOGO_ASSETS[0]?.id ?? "";

export const DEFAULT_SETTINGS: QrSettings = {
  url: "",
  presetId: PRESETS[0].presetId,
  foregroundColor: PRESETS[0].foregroundColor,
  backgroundColor: PRESETS[0].backgroundColor,
  transparentBackground: false,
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
  return !normalized || getQrDataByteLength(normalized) <= QR_DATA_MAX_BYTES;
}

export function getSafeQrData(value: string): string {
  const normalized = normalizeUrl(value);
  if (!normalized) {
    return DEFAULT_QR_URL;
  }

  return isValidUrl(normalized) && isQrDataLengthValid(normalized) ? normalized : DEFAULT_QR_URL;
}

export function applyPreset(settings: QrSettings, preset: BrandPreset): QrSettings {
  return {
    ...settings,
    presetId: preset.presetId,
    foregroundColor: preset.foregroundColor,
    backgroundColor: preset.backgroundColor,
    transparentBackground: preset.transparentBackground,
    logoId: getPresetDefaultLogoId(preset),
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

export function getLogoImage(settings: QrSettings): string | undefined {
  if (settings.logoMode === "none") {
    return undefined;
  }

  return LOGO_ASSETS.find((logo) => logo.id === settings.logoId)?.src ?? LOGO_ASSETS[0].src;
}

export function getPresetById(presetId: string): BrandPreset {
  return PRESETS.find((preset) => preset.presetId === presetId) ?? PRESETS[0];
}

export function getPresetLogos(presetId: string): LogoAsset[] {
  return LOGO_ASSETS.filter((logo) => logo.presetId === presetId);
}

export function getPresetDefaultLogoId(preset: BrandPreset): string {
  return preset.logoIds[0] ?? DEFAULT_LOGO_ID;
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
      type: "square",
      roundSize: true,
    },
    cornersSquareOptions: {
      color: foregroundColor,
      type: "extra-rounded",
    },
    cornersDotOptions: {
      color: foregroundColor,
      type: "dot",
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

function slugify(value: string): string {
  return value
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function humanizeLogoName(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/^Color=/, "")
    .replace(/[-_]+/g, " ")
    .trim();
}

function getLogoSortRank(logo: LogoAsset): string {
  if (logo.presetId === "main" && logo.name === "Coral on Pink") {
    return `${logo.presetId}-00`;
  }

  return `${logo.presetId}-${logo.name}`;
}
