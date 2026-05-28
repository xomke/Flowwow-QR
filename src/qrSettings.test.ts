import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  DEFAULT_LOGO_ID,
  QR_DATA_MAX_BYTES,
  buildQrOptions,
  getQrDataByteLength,
  getLogoImage,
  getSafeQrData,
  isQrDataLengthValid,
  isValidUrl,
  normalizeHexColor,
  mapCornerDotType,
  mapCornerSquareType,
  normalizeCornerDotType,
  normalizeCornerSquareType,
  normalizeUrl,
  toCssColor,
} from "./qrSettings";
import { clusterShapePath, cornerDotShapePath, cornerSquareRingPath, dropShapePath, heartShapePath } from "./qrExtensions";

describe("URL helpers", () => {
  it("adds https to bare domains", () => {
    expect(normalizeUrl("example.com/path")).toBe("https://example.com/path");
  });

  it("accepts http and https URLs", () => {
    expect(isValidUrl("https://example.com")).toBe(true);
    expect(isValidUrl("http://example.com")).toBe(true);
  });

  it("rejects empty values", () => {
    expect(isValidUrl(" ")).toBe(false);
  });

  it("rejects QR data above the safe byte limit", () => {
    const longUrl = `https://example.com/${"a".repeat(QR_DATA_MAX_BYTES + 1)}`;

    expect(getQrDataByteLength(longUrl)).toBeGreaterThan(QR_DATA_MAX_BYTES);
    expect(isQrDataLengthValid(longUrl)).toBe(false);
    expect(getSafeQrData(longUrl)).toBe(DEFAULT_SETTINGS.url);
  });
});

describe("buildQrOptions", () => {
  it("uses the new brand defaults", () => {
    const options = buildQrOptions(DEFAULT_SETTINGS);

    expect(DEFAULT_SETTINGS.foregroundColor).toBe("370B27");
    expect(DEFAULT_SETTINGS.backgroundColor).toBe("FFFFFF");
    expect(DEFAULT_SETTINGS.url).toBe("https://flowwow.com/");
    expect(DEFAULT_SETTINGS.dotType).toBe("square");
    expect(DEFAULT_SETTINGS.cornerSquareType).toBe("drop-up-soft");
    expect(DEFAULT_SETTINGS.cornerDotType).toBe("cluster");
    expect(DEFAULT_SETTINGS.logoSize).toBe(0.34);
    expect(DEFAULT_SETTINGS.logoMargin).toBe(10);
    expect(DEFAULT_SETTINGS.logoId).toBe(DEFAULT_LOGO_ID);
    expect(options.dotsOptions?.color).toBe("#370B27");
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
        dotType: "rounded",
      },
      512,
    );

    expect(options.width).toBe(512);
    expect(options.height).toBe(512);
    expect(options.data).toBe("https://brand.test");
    expect(options.dotsOptions?.color).toBe("#111111");
    expect(options.dotsOptions?.type).toBe("rounded");
    expect(options.qrOptions?.errorCorrectionLevel).toBe("H");
  });

  it("does not pass overlong URLs into qr-code-styling", () => {
    const options = buildQrOptions({
      ...DEFAULT_SETTINGS,
      url: `https://example.com/${"a".repeat(QR_DATA_MAX_BYTES + 1)}`,
    });

    expect(options.data).toBe(DEFAULT_SETTINGS.url);
  });

  it("supports transparent background", () => {
    const options = buildQrOptions({
      ...DEFAULT_SETTINGS,
      transparentBackground: true,
    });

    expect(options.backgroundOptions?.color).toBe("transparent");
  });

  it("falls back custom corner shapes to qr-code-styling-safe values", () => {
    const options = buildQrOptions({
      ...DEFAULT_SETTINGS,
      cornerSquareType: "leaf-left",
      cornerDotType: "heart",
    });

    expect(options.cornersSquareOptions?.type).toBe("extra-rounded");
    expect(options.cornersDotOptions?.type).toBe("dot");
  });
});

describe("hex helpers", () => {
  it("stores colors without a hash and converts to CSS only for options", () => {
    expect(normalizeHexColor("#370b27")).toBe("370B27");
    expect(normalizeHexColor("37-0b-27")).toBe("370B27");
    expect(toCssColor("370B27")).toBe("#370B27");
  });
});

describe("custom shape paths", () => {
  it("builds the drop shape with a straight left edge and continuous outer curve", () => {
    const path = dropShapePath(0, 0, 100);

    expect(path).toContain("M 0 0");
    expect(path).toContain("H 55");
    expect(path).toContain("C 82 0, 100 22, 100 50");
    expect(path).toContain("V 0");
  });

  it("uses a one-module finder inset for custom corner rings", () => {
    const outerSize = 70;
    const inset = outerSize / 7;
    const innerSize = outerSize - inset * 2;

    expect(inset).toBe(10);
    expect(innerSize).toBe(50);
  });

  it("builds custom corner rings from the same paths used in previews", () => {
    expect(cornerSquareRingPath("rounded-medium", 0, 0, 70)).toContain("Q 70 0 70 9.8");
    expect(cornerSquareRingPath("rounded-large", 0, 0, 70)).toContain("Q 70 0 70 18.2");
    expect(cornerSquareRingPath("drop-square", 0, 0, 70)).toContain("M 0 0 H 38.5");
    expect(cornerSquareRingPath("drop-soft", 0, 0, 70)).toContain("M 0 0 H 49");
    expect(cornerSquareRingPath("drop-left", 0, 0, 70)).toContain("M 70 0");
    expect(cornerSquareRingPath("drop-left-soft", 0, 0, 70)).toContain("M 70 0 H 21");
    expect(cornerSquareRingPath("drop-up-soft", 0, 0, 70)).toContain("M 70 70 H 21");
    expect(cornerSquareRingPath("drop-corner", 0, 0, 70)).toContain("V 70 H 29.4");
    expect(cornerSquareRingPath("soft-corner", 0, 0, 70)).toContain("C 0 7");
    expect(cornerSquareRingPath("leaf-left", 0, 0, 70)).toContain("M 70 70");
    expect(cornerSquareRingPath("leaf-right", 0, 0, 70)).toContain("V 70");
    expect(cornerSquareRingPath("soft-square", 0, 0, 70)).toContain("Q 70 70");
  });

  it("builds new center shapes from reusable paths", () => {
    expect(cornerDotShapePath("drop-left", 0, 0, 70)).toContain("M 70 0");
    expect(cornerDotShapePath("drop-soft", 0, 0, 70)).toContain("M 0 0 H 49");
    expect(cornerDotShapePath("drop-left-soft", 0, 0, 70)).toContain("M 70 0 H 21");
    expect(cornerDotShapePath("drop-up", 0, 0, 70)).toContain("M 70 70");
    expect(cornerDotShapePath("drop-up-soft", 0, 0, 70)).toContain("M 70 70 H 21");
    expect(cornerDotShapePath("drop-corner", 0, 0, 70)).toContain("V 70");
    expect(clusterShapePath(0, 0, 70)).toContain("A 14.35 14.35");
  });

  it("builds a centered compact heart path", () => {
    const path = heartShapePath(0, 0, 100);

    expect(path).toContain("M 50 86");
    expect(path).toContain("C 22 62");
    expect(path).toContain("Z");
  });
});

describe("shape mapping", () => {
  it("keeps built-in corner shape values", () => {
    expect(mapCornerSquareType("square")).toBe("square");
    expect(mapCornerSquareType("dot")).toBe("dot");
    expect(mapCornerSquareType("extra-rounded")).toBe("extra-rounded");
    expect(mapCornerDotType("square")).toBe("square");
    expect(mapCornerDotType("dot")).toBe("dot");
  });

  it("maps custom shape ids to safe library fallbacks", () => {
    expect(mapCornerSquareType("leaf-right")).toBe("extra-rounded");
    expect(mapCornerSquareType("soft-square")).toBe("square");
    expect(mapCornerSquareType("drop-square")).toBe("extra-rounded");
    expect(mapCornerSquareType("drop-soft")).toBe("extra-rounded");
    expect(mapCornerSquareType("drop-left")).toBe("extra-rounded");
    expect(mapCornerSquareType("drop-left-soft")).toBe("extra-rounded");
    expect(mapCornerSquareType("drop-up-soft")).toBe("extra-rounded");
    expect(mapCornerSquareType("drop-corner")).toBe("extra-rounded");
    expect(mapCornerSquareType("soft-corner")).toBe("extra-rounded");
    expect(mapCornerSquareType("rounded-small")).toBe("extra-rounded");
    expect(mapCornerSquareType("rounded-medium")).toBe("extra-rounded");
    expect(mapCornerSquareType("rounded-large")).toBe("extra-rounded");
    expect(mapCornerDotType("soft-square")).toBe("square");
    expect(mapCornerDotType("drop")).toBe("dot");
    expect(mapCornerDotType("drop-soft")).toBe("dot");
    expect(mapCornerDotType("drop-left")).toBe("dot");
    expect(mapCornerDotType("drop-left-soft")).toBe("dot");
    expect(mapCornerDotType("drop-up")).toBe("dot");
    expect(mapCornerDotType("drop-up-soft")).toBe("dot");
    expect(mapCornerDotType("drop-corner")).toBe("dot");
    expect(mapCornerDotType("leaf")).toBe("dot");
    expect(mapCornerDotType("heart")).toBe("dot");
    expect(mapCornerDotType("cluster")).toBe("dot");
  });

  it("normalizes retired corner options to active release options", () => {
    expect(normalizeCornerSquareType("leaf-right")).toBe("drop-square");
    expect(normalizeCornerSquareType("drop-corner")).toBe("soft-corner");
    expect(normalizeCornerSquareType("soft-square")).toBe("rounded-medium");
    expect(normalizeCornerSquareType("rounded-small")).toBe("rounded-medium");
    expect(normalizeCornerDotType("leaf")).toBe("drop");
    expect(normalizeCornerDotType("drop-corner")).toBe("drop-corner");
  });
});
