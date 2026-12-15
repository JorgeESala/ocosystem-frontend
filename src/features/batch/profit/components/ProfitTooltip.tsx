import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { computeTooltipPosition } from "../utils/tooltipPosition";

interface ProfitTooltipProps {
  title: string;
  content: React.ReactNode;
  children: React.ReactNode;
  testId?: string;
  className?: string;
  as?: "span" | "div";
}

export const ProfitTooltip: React.FC<ProfitTooltipProps> = ({
  title,
  content,
  children,
  testId,
  className = "",
  as = "span",
}) => {
  const tooltipId = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    const tooltip = tooltipRef.current;
    if (!trigger || !tooltip) return;
    const anchor = trigger.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const next = computeTooltipPosition(
      {
        top: anchor.top,
        bottom: anchor.bottom,
        left: anchor.left,
        right: anchor.right,
        width: anchor.width,
        height: anchor.height,
      },
      { width: tooltipRect.width, height: tooltipRect.height },
      { width: window.innerWidth, height: window.innerHeight },
    );
    setPosition({ top: next.top, left: next.left });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const setTrigger = (node: HTMLElement | null) => {
    triggerRef.current = node;
  };

  const triggerProps = {
    ref: setTrigger,
    tabIndex: 0,
    "aria-describedby": open ? tooltipId : undefined,
    "data-testid": testId ? `${testId}-trigger` : undefined,
    className: `${className} cursor-help rounded focus-visible:ring-1 focus-visible:ring-blue-400 focus-visible:outline-none`,
    onMouseEnter: () => setOpen(true),
    onMouseLeave: () => setOpen(false),
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
    onClick: () => setOpen(true),
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === "Escape") setOpen(false);
    },
  };

  return (
    <>
      {as === "div" ? (
        <div {...triggerProps}>{children}</div>
      ) : (
        <span {...triggerProps}>{children}</span>
      )}
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={tooltipRef}
              id={tooltipId}
              role="tooltip"
              data-testid={testId}
              className="pointer-events-none fixed z-[1000] w-80 max-w-[calc(100vw-1rem)] rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal break-words text-gray-300 shadow-xl"
              style={{
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                visibility: position ? "visible" : "hidden",
              }}
            >
              <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
                {title}
              </p>
              <div className="space-y-1.5">{content}</div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
};

export const FormulaLine: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div className="flex flex-wrap items-center gap-1 rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] break-words text-blue-400">
    {children}
  </div>
);
