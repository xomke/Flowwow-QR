import type { ExtensionFunction } from "qr-code-styling";
import {
  DEFAULT_SETTINGS,
  toCssColor,
  type CornerDotType,
  type CornerSquareType,
  type QrSettings,
} from "./qrSettings";

const CUSTOM_CORNER_SQUARES: CornerSquareType[] = [
  "rounded-small",
  "rounded-medium",
  "rounded-large",
  "leaf-left",
  "leaf-right",
  "soft-square",
  "drop-square",
  "drop-soft",
  "drop-left",
  "drop-left-soft",
  "drop-up-soft",
  "drop-corner",
  "soft-corner",
];
const CUSTOM_CORNER_DOTS: CornerDotType[] = [
  "soft-square",
  "drop",
  "drop-soft",
  "drop-left",
  "drop-left-soft",
  "drop-up",
  "drop-up-soft",
  "drop-corner",
  "leaf",
  "heart",
  "cluster",
];
const DIRECTIONAL_CORNER_DOTS: CornerDotType[] = [
  "drop",
  "drop-soft",
  "drop-left",
  "drop-left-soft",
  "drop-up",
  "drop-up-soft",
  "drop-corner",
  "leaf",
];

export function hasCustomFinderShapes(settings: QrSettings): boolean {
  return (
    CUSTOM_CORNER_SQUARES.includes(settings.cornerSquareType) ||
    CUSTOM_CORNER_DOTS.includes(settings.cornerDotType)
  );
}

export function createFinderShapeExtension(settings: QrSettings): ExtensionFunction | undefined {
  if (!hasCustomFinderShapes(settings)) {
    return undefined;
  }

  return (svg) => {
    const color = toCssColor(settings.foregroundColor, DEFAULT_SETTINGS.foregroundColor);
    const squareRects = Array.from(svg.querySelectorAll<SVGRectElement>('rect[clip-path*="corners-square"]'));
    const dotRects = Array.from(svg.querySelectorAll<SVGRectElement>('rect[clip-path*="corners-dot"]'));

    const customLayer = svg.querySelector("[data-custom-finder-shapes]");
    customLayer?.remove();

    const layer = createSvgElement("g");
    layer.setAttribute("data-custom-finder-shapes", "true");

    if (CUSTOM_CORNER_SQUARES.includes(settings.cornerSquareType)) {
      squareRects.forEach((rect) => {
        rect.setAttribute("display", "none");
        const box = rectBox(rect);
        const position = getCornerPosition(box, svg);
        const path = createSvgElement("path");
        path.setAttribute("d", cornerSquareRingPath(settings.cornerSquareType, box.x, box.y, box.width));
        path.setAttribute("fill", color);
        path.setAttribute("fill-rule", "evenodd");
        path.setAttribute("transform", cornerRotation(position, box));
        layer.appendChild(path);
      });
    }

    if (CUSTOM_CORNER_DOTS.includes(settings.cornerDotType)) {
      dotRects.forEach((rect) => {
        rect.setAttribute("display", "none");
        const box = rectBox(rect);
        const position = getCornerPosition(box, svg);
        const path = createSvgElement("path");
        path.setAttribute("d", cornerDotShapePath(settings.cornerDotType, box.x, box.y, box.width));
        path.setAttribute("fill", color);
        if (DIRECTIONAL_CORNER_DOTS.includes(settings.cornerDotType)) {
          path.setAttribute("transform", cornerRotation(position, box));
        }
        layer.appendChild(path);
      });
    }

    svg.appendChild(layer);
  };
}

function createSvgElement<T extends keyof SVGElementTagNameMap>(tagName: T): SVGElementTagNameMap[T] {
  return document.createElementNS("http://www.w3.org/2000/svg", tagName);
}

function rectBox(rect: SVGRectElement) {
  return {
    x: Number(rect.getAttribute("x") ?? 0),
    y: Number(rect.getAttribute("y") ?? 0),
    width: Number(rect.getAttribute("width") ?? 0),
    height: Number(rect.getAttribute("height") ?? 0),
  };
}

function getCornerPosition(box: ReturnType<typeof rectBox>, svg: SVGElement): "top-left" | "top-right" | "bottom-left" {
  const viewBox = svg.getAttribute("viewBox")?.split(/\s+/).map(Number);
  const width = viewBox?.[2] || Number(svg.getAttribute("width") || 0);
  const height = viewBox?.[3] || Number(svg.getAttribute("height") || 0);
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;

  if (centerX > width / 2) {
    return "top-right";
  }

  if (centerY > height / 2) {
    return "bottom-left";
  }

  return "top-left";
}

export function cornerSquareRingPath(type: CornerSquareType, x: number, y: number, size: number) {
  const inset = size / 7;
  const inner = {
    x: x + inset,
    y: y + inset,
    width: size - inset * 2,
    height: size - inset * 2,
  };

  if (type === "rounded-small") {
    return roundedCornerRingPath(x, y, size, inner, 0.08);
  }

  if (type === "rounded-medium") {
    return roundedCornerRingPath(x, y, size, inner, 0.14);
  }

  if (type === "rounded-large") {
    return roundedCornerRingPath(x, y, size, inner, 0.26);
  }

  if (type === "soft-square") {
    return roundedCornerRingPath(x, y, size, inner, 0.18);
  }

  if (type === "leaf-left") {
    return `${rotatedDropShapePath(x, y, size)} ${rotatedDropShapePath(inner.x, inner.y, inner.width)}`;
  }

  if (type === "leaf-right") {
    return `${shoulderedDropShapePath(x, y, size)} ${shoulderedDropShapePath(inner.x, inner.y, inner.width)}`;
  }

  if (type === "drop-left") {
    return `${mirroredDropShapePath(x, y, size)} ${mirroredDropShapePath(inner.x, inner.y, inner.width)}`;
  }

  if (type === "drop-soft") {
    return `${softDropShapePath(x, y, size)} ${softDropShapePath(inner.x, inner.y, inner.width)}`;
  }

  if (type === "drop-left-soft") {
    return `${softMirroredDropShapePath(x, y, size)} ${softMirroredDropShapePath(inner.x, inner.y, inner.width)}`;
  }

  if (type === "drop-up-soft") {
    return `${softRotatedDropShapePath(x, y, size)} ${softRotatedDropShapePath(inner.x, inner.y, inner.width)}`;
  }

  if (type === "drop-corner") {
    return `${cornerDropShapePath(x, y, size)} ${cornerDropShapePath(inner.x, inner.y, inner.width)}`;
  }

  if (type === "soft-corner") {
    return `${softCornerShapePath(x, y, size)} ${softCornerShapePath(inner.x, inner.y, inner.width)}`;
  }

  return `${dropShapePath(x, y, size)} ${dropShapePath(inner.x, inner.y, inner.width)}`;
}

function roundedCornerRingPath(
  x: number,
  y: number,
  size: number,
  inner: { x: number; y: number; width: number; height: number },
  radiusRatio: number,
) {
  return `${roundedRectPath(x, y, size, size, size * radiusRatio)} ${roundedRectPath(
    inner.x,
    inner.y,
    inner.width,
    inner.height,
    inner.width * radiusRatio,
  )}`;
}

export function cornerDotShapePath(type: CornerDotType, x: number, y: number, size: number) {
  if (type === "soft-square") {
    return roundedRectPath(x, y, size, size, size * 0.22);
  }

  if (type === "drop") {
    return dropShapePath(x, y, size);
  }

  if (type === "drop-soft") {
    return softDropShapePath(x, y, size);
  }

  if (type === "drop-left") {
    return mirroredDropShapePath(x, y, size);
  }

  if (type === "drop-left-soft") {
    return softMirroredDropShapePath(x, y, size);
  }

  if (type === "drop-up") {
    return rotatedDropShapePath(x, y, size);
  }

  if (type === "drop-up-soft") {
    return softRotatedDropShapePath(x, y, size);
  }

  if (type === "drop-corner") {
    return cornerDropShapePath(x, y, size);
  }

  if (type === "leaf") {
    return leafPath(x, y, size, "right");
  }

  if (type === "heart") {
    return heartShapePath(x, y, size);
  }

  if (type === "cluster") {
    return clusterShapePath(x, y, size);
  }

  return roundedRectPath(x, y, size, size, 0);
}

export function roundedRectPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  return `M ${x + r} ${y} H ${x + width - r} Q ${x + width} ${y} ${x + width} ${y + r} V ${
    y + height - r
  } Q ${x + width} ${y + height} ${x + width - r} ${y + height} H ${x + r} Q ${x} ${y + height} ${x} ${
    y + height - r
  } V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
}

export function leafPath(x: number, y: number, size: number, side: "left" | "right") {
  if (side === "left") {
    return `M ${x} ${y} H ${x + size * 0.62} C ${x + size * 0.88} ${y}, ${x + size} ${y + size * 0.2}, ${
      x + size
    } ${y + size * 0.5} C ${x + size} ${y + size * 0.82}, ${x + size * 0.74} ${y + size}, ${
      x + size * 0.5
    } ${y + size} C ${x + size * 0.22} ${y + size}, ${x} ${y + size * 0.76}, ${x} ${y + size * 0.5} Z`;
  }

  return `M ${x + size} ${y} H ${x + size * 0.38} C ${x + size * 0.1} ${y}, ${x} ${y + size * 0.2}, ${x} ${
    y + size * 0.5
  } C ${x} ${y + size * 0.82}, ${x + size * 0.24} ${y + size}, ${x + size * 0.5} ${y + size} H ${
    x + size
  } Z`;
}

export function dropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(0, 0)}`,
    `H ${x + size * 0.55}`,
    `C ${point(0.82, 0)}, ${point(1, 0.22)}, ${point(1, 0.5)}`,
    `C ${point(1, 0.8)}, ${point(0.76, 1)}, ${point(0.5, 1)}`,
    `C ${point(0.24, 1)}, ${point(0, 0.8)}, ${point(0, 0.54)}`,
    `V ${y}`,
    "Z",
  ].join(" ");
}

export function softDropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(0, 0)}`,
    `H ${x + size * 0.7}`,
    `C ${point(0.88, 0)}, ${point(1, 0.12)}, ${point(1, 0.3)}`,
    `V ${y + size * 0.7}`,
    `C ${point(1, 0.88)}, ${point(0.88, 1)}, ${point(0.7, 1)}`,
    `H ${x + size * 0.3}`,
    `C ${point(0.12, 1)}, ${point(0, 0.88)}, ${point(0, 0.7)}`,
    `V ${y}`,
    "Z",
  ].join(" ");
}

export function mirroredDropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(1, 0)}`,
    `H ${x + size * 0.45}`,
    `C ${point(0.18, 0)}, ${point(0, 0.22)}, ${point(0, 0.5)}`,
    `C ${point(0, 0.8)}, ${point(0.24, 1)}, ${point(0.5, 1)}`,
    `C ${point(0.76, 1)}, ${point(1, 0.8)}, ${point(1, 0.54)}`,
    `V ${y}`,
    "Z",
  ].join(" ");
}

export function softMirroredDropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(1, 0)}`,
    `H ${x + size * 0.3}`,
    `C ${point(0.12, 0)}, ${point(0, 0.12)}, ${point(0, 0.3)}`,
    `V ${y + size * 0.7}`,
    `C ${point(0, 0.88)}, ${point(0.12, 1)}, ${point(0.3, 1)}`,
    `H ${x + size * 0.7}`,
    `C ${point(0.88, 1)}, ${point(1, 0.88)}, ${point(1, 0.7)}`,
    `V ${y}`,
    "Z",
  ].join(" ");
}

export function rotatedDropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(1, 1)}`,
    `H ${x + size * 0.45}`,
    `C ${point(0.18, 1)}, ${point(0, 0.78)}, ${point(0, 0.5)}`,
    `C ${point(0, 0.2)}, ${point(0.24, 0)}, ${point(0.5, 0)}`,
    `C ${point(0.76, 0)}, ${point(1, 0.2)}, ${point(1, 0.46)}`,
    `V ${y + size}`,
    "Z",
  ].join(" ");
}

export function softRotatedDropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(1, 1)}`,
    `H ${x + size * 0.3}`,
    `C ${point(0.12, 1)}, ${point(0, 0.88)}, ${point(0, 0.7)}`,
    `V ${y + size * 0.3}`,
    `C ${point(0, 0.12)}, ${point(0.12, 0)}, ${point(0.3, 0)}`,
    `H ${x + size * 0.7}`,
    `C ${point(0.88, 0)}, ${point(1, 0.12)}, ${point(1, 0.3)}`,
    `V ${y + size}`,
    "Z",
  ].join(" ");
}

export function shoulderedDropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(0, 0)}`,
    `H ${x + size * 0.58}`,
    `C ${point(0.84, 0)}, ${point(1, 0.22)}, ${point(1, 0.5)}`,
    `V ${y + size}`,
    `H ${x + size * 0.42}`,
    `C ${point(0.18, 1)}, ${point(0, 0.78)}, ${point(0, 0.5)}`,
    `V ${y}`,
    "Z",
  ].join(" ");
}

export function cornerDropShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(0, 0)}`,
    `H ${x + size * 0.58}`,
    `C ${point(0.84, 0)}, ${point(1, 0.2)}, ${point(1, 0.48)}`,
    `V ${y + size}`,
    `H ${x + size * 0.42}`,
    `C ${point(0.18, 1)}, ${point(0, 0.78)}, ${point(0, 0.5)}`,
    `V ${y}`,
    "Z",
  ].join(" ");
}

export function softCornerShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(0, 0.28)}`,
    `C ${point(0, 0.1)}, ${point(0.1, 0)}, ${point(0.28, 0)}`,
    `H ${x + size}`,
    `V ${y + size}`,
    `H ${x}`,
    `V ${y + size * 0.28}`,
    "Z",
  ].join(" ");
}

export function heartShapePath(x: number, y: number, size: number) {
  const point = (px: number, py: number) => `${x + size * px} ${y + size * py}`;

  return [
    `M ${point(0.5, 0.86)}`,
    `C ${point(0.22, 0.62)}, ${point(0.1, 0.48)}, ${point(0.1, 0.32)}`,
    `C ${point(0.1, 0.18)}, ${point(0.2, 0.08)}, ${point(0.34, 0.08)}`,
    `C ${point(0.42, 0.08)}, ${point(0.48, 0.12)}, ${point(0.5, 0.2)}`,
    `C ${point(0.52, 0.12)}, ${point(0.58, 0.08)}, ${point(0.66, 0.08)}`,
    `C ${point(0.8, 0.08)}, ${point(0.9, 0.18)}, ${point(0.9, 0.32)}`,
    `C ${point(0.9, 0.48)}, ${point(0.78, 0.62)}, ${point(0.5, 0.86)}`,
    "Z",
  ].join(" ");
}

export function clusterShapePath(x: number, y: number, size: number) {
  const radius = size * 0.205;
  const centers = [
    [0.21, 0.21],
    [0.5, 0.21],
    [0.79, 0.21],
    [0.21, 0.5],
    [0.5, 0.5],
    [0.79, 0.5],
    [0.21, 0.79],
    [0.5, 0.79],
    [0.79, 0.79],
  ];

  return centers
    .map(([cx, cy]) => circlePath(x + size * cx, y + size * cy, radius))
    .join(" ");
}

function circlePath(cx: number, cy: number, radius: number) {
  return `M ${cx - radius} ${cy} A ${radius} ${radius} 0 1 0 ${cx + radius} ${cy} A ${radius} ${radius} 0 1 0 ${
    cx - radius
  } ${cy} Z`;
}

function cornerRotation(position: "top-left" | "top-right" | "bottom-left", box: ReturnType<typeof rectBox>) {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  if (position === "top-right") {
    return `rotate(90 ${cx} ${cy})`;
  }

  if (position === "bottom-left") {
    return `rotate(-90 ${cx} ${cy})`;
  }

  return "";
}
