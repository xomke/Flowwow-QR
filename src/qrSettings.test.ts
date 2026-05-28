import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  DEFAULT_LOGO_ID,
  DEFAULT_QR_URL,
  BRAND_LOGO_MARGIN,
  BRAND_LOGO_SIZE,
  QR_DATA_MAX_BYTES,
  LOGO_ASSETS,
  PRESETS,
  applyPreset,
  buildQrOptions,
  getQrDataByteLength,
  getLogoImage,
  getPresetLogos,
  getSafeQrData,
  isQrDataLengthValid,
  isValidUrl,
  normalizeHexColor,
  normalizeUrl,
  toCssColor,
} from "./qrSettings";
import { clusterShapePath, cornerSquareRingPath } from "./qrExtensions";

describe("URL helpers", () => {
  it("adds https to bare domains", () => {
    expect(normalizeUrl("example.com/path")).toBe("https://example.com/path");
  });

  it("accepts http and https URLs", () => {
    expect(isValidUrl("https://example.com")).toBe(true);
    expect(isValidUrl("http://example.com")).toBe(true);
  });

  it("rejects empty values as explicit URLs", () => {
    expect(isValidUrl(" ")).toBe(false);
  });

  it("rejects malformed URL values", () => {
    expect(isValidUrl("not a url")).toBe(false);
  });

  it("uses the default QR URL for empty input", () => {
    expect(isQrDataLengthValid("")).toBe(true);
    expect(getSafeQrData("")).toBe(DEFAULT_QR_URL);
  });

  it("rejects QR data above the safe byte limit", () => {
    const longUrl = `https://example.com/${"a".repeat(QR_DATA_MAX_BYTES + 1)}`;

    expect(getQrDataByteLength(longUrl)).toBeGreaterThan(QR_DATA_MAX_BYTES);
    expect(isQrDataLengthValid(longUrl)).toBe(false);
    expect(getSafeQrData(longUrl)).toBe(DEFAULT_QR_URL);
  });
});

describe("buildQrOptions", () => {
  it("uses the new brand defaults", () => {
    const options = buildQrOptions(DEFAULT_SETTINGS);

    expect(DEFAULT_SETTINGS.foregroundColor).toBe("370B27");
    expect(DEFAULT_SETTINGS.backgroundColor).toBe("FFFFFF");
    expect(DEFAULT_SETTINGS.url).toBe("");
    expect(options.data).toBe(DEFAULT_QR_URL);
    expect(DEFAULT_SETTINGS.logoSize).toBe(0.34);
    expect(DEFAULT_SETTINGS.logoMargin).toBe(10);
    expect(DEFAULT_SETTINGS.logoId).toBe(DEFAULT_LOGO_ID);
    expect(options.dotsOptions?.color).toBe("#370B27");
    expect(options.dotsOptions?.type).toBe("square");
    expect(options.cornersSquareOptions?.type).toBe("extra-rounded");
    expect(options.cornersDotOptions?.type).toBe("dot");
    expect(options.backgroundOptions?.color).toBe("#FFFFFF");
    expect(getLogoImage(DEFAULT_SETTINGS)).toContain("Coral");
  });

  it("maps settings to qr-code-styling options", () => {
    const options = buildQrOptions(
      {
        ...DEFAULT_SETTINGS,
        url: "brand.test",
        foregroundColor: "111111",
        backgroundColor: "FFFFFF",
      },
      512,
    );

    expect(options.width).toBe(512);
    expect(options.height).toBe(512);
    expect(options.data).toBe("https://brand.test");
    expect(options.dotsOptions?.color).toBe("#111111");
    expect(options.dotsOptions?.type).toBe("square");
    expect(options.qrOptions?.errorCorrectionLevel).toBe("H");
  });

  it("does not pass overlong URLs into qr-code-styling", () => {
    const options = buildQrOptions({
      ...DEFAULT_SETTINGS,
      url: `https://example.com/${"a".repeat(QR_DATA_MAX_BYTES + 1)}`,
    });

    expect(options.data).toBe(DEFAULT_QR_URL);
  });

  it("supports transparent background", () => {
    const options = buildQrOptions({
      ...DEFAULT_SETTINGS,
      transparentBackground: true,
    });

    expect(options.backgroundOptions?.color).toBe("transparent");
  });

  it("hides the logo in no-logo mode", () => {
    const options = buildQrOptions({
      ...DEFAULT_SETTINGS,
      logoMode: "none",
    });

    expect(options.image).toBeUndefined();
    expect(getLogoImage({ ...DEFAULT_SETTINGS, logoMode: "none" })).toBeUndefined();
  });
});

describe("presets", () => {
  it("builds direction presets from logo folders", () => {
    expect(PRESETS.map((preset) => preset.presetId)).toEqual(["main", "school", "couriers", "seller"]);
    expect(getPresetLogos("main")).toHaveLength(4);
    expect(getPresetLogos("school")).toHaveLength(3);
    expect(getPresetLogos("couriers")).toHaveLength(1);
    expect(getPresetLogos("seller")).toHaveLength(1);
  });

  it("keeps every direction logo at the main QR size", () => {
    expect(PRESETS.every((preset) => preset.logoSize === BRAND_LOGO_SIZE)).toBe(true);
    expect(PRESETS.every((preset) => preset.logoMargin === BRAND_LOGO_MARGIN)).toBe(true);
  });

  it("moves settings to the selected preset and its default logo", () => {
    const school = PRESETS.find((preset) => preset.presetId === "school");
    expect(school).toBeDefined();

    const nextSettings = applyPreset(DEFAULT_SETTINGS, school!);

    expect(nextSettings.presetId).toBe("school");
    expect(getPresetLogos("school").map((logo) => logo.id)).toContain(nextSettings.logoId);
    expect(LOGO_ASSETS.find((logo) => logo.id === nextSettings.logoId)?.presetId).toBe("school");
  });
});

describe("hex helpers", () => {
  it("stores colors without a hash and converts to CSS only for options", () => {
    expect(normalizeHexColor("#370b27")).toBe("370B27");
    expect(normalizeHexColor("37-0b-27")).toBe("370B27");
    expect(toCssColor("370B27")).toBe("#370B27");
  });
});

describe("fixed finder shape paths", () => {
  it("keeps the branded soft vertical drop corners and cluster centers", () => {
    expect(cornerSquareRingPath(0, 0, 70)).toContain("M 70 70 H 21");
    expect(clusterShapePath(0, 0, 70)).toContain("A 14.35 14.35");
  });
});
