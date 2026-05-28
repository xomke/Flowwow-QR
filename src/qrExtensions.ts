import type { ExtensionFunction } from "qr-code-styling";
import { DEFAULT_SETTINGS, toCssColor, type QrSettings } from "./qrSettings";

export function createFinderShapeExtension(settings: Pick<QrSettings, "foregroundColor">): ExtensionFunction {
  return (svg) => {
    const color = toCssColor(settings.foregroundColor, DEFAULT_SETTINGS.foregroundColor);
    const squareRects = Array.from(svg.querySelectorAll<SVGRectElement>('rect[clip-path*="corners-square"]'));
    const dotRects = Array.from(svg.querySelectorAll<SVGRectElement>('rect[clip-path*="corners-dot"]'));

    const customLayer = svg.querySelector("[data-custom-finder-shapes]");
    customLayer?.remove();

    const layer = createSvgElement("g");
    layer.setAttribute("data-custom-finder-shapes", "true");

    squareRects.forEach((rect) => {
      rect.setAttribute("display", "none");
      const box = rectBox(rect);
      const position = getCornerPosition(box, svg);
      const path = createSvgElement("path");
      path.setAttribute("d", cornerSquareRingPath(box.x, box.y, box.width));
      path.setAttribute("fill", color);
      path.setAttribute("fill-rule", "evenodd");
      path.setAttribute("transform", cornerRotation(position, box));
      layer.appendChild(path);
    });

    dotRects.forEach((rect) => {
      rect.setAttribute("display", "none");
      const box = rectBox(rect);
      const path = createSvgElement("path");
      path.setAttribute("d", clusterShapePath(box.x, box.y, box.width));
      path.setAttribute("fill", color);
      layer.appendChild(path);
    });

    svg.appendChild(layer);
  };
}

export function cornerSquareRingPath(x: number, y: number, size: number) {
  const inset = size / 7;
  const inner = {
    x: x + inset,
    y: y + inset,
    width: size - inset * 2,
  };

  return `${softRotatedDropShapePath(x, y, size)} ${softRotatedDropShapePath(inner.x, inner.y, inner.width)}`;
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

  return centers.map(([cx, cy]) => circlePath(x + size * cx, y + size * cy, radius)).join(" ");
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

function softRotatedDropShapePath(x: number, y: number, size: number) {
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
