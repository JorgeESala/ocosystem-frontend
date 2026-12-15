export interface TooltipRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

export interface TooltipSize {
  width: number;
  height: number;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface TooltipPosition {
  top: number;
  left: number;
  placement: "top" | "bottom";
}

export const computeTooltipPosition = (
  anchor: TooltipRect,
  tooltip: TooltipSize,
  viewport: ViewportSize,
  options?: { gap?: number; margin?: number },
): TooltipPosition => {
  const gap = options?.gap ?? 8;
  const margin = options?.margin ?? 8;
  const spaceAbove = anchor.top - gap - margin;
  const spaceBelow = viewport.height - anchor.bottom - gap - margin;
  const placement: "top" | "bottom" =
    spaceAbove >= tooltip.height || spaceAbove >= spaceBelow ? "top" : "bottom";

  let top =
    placement === "top"
      ? anchor.top - gap - tooltip.height
      : anchor.bottom + gap;
  const maxTop = Math.max(margin, viewport.height - margin - tooltip.height);
  top = Math.min(Math.max(top, margin), maxTop);

  const anchorCenter = anchor.left + anchor.width / 2;
  let left = anchorCenter - tooltip.width / 2;
  const maxLeft = Math.max(margin, viewport.width - margin - tooltip.width);
  left = Math.min(Math.max(left, margin), maxLeft);

  return { top, left, placement };
};
