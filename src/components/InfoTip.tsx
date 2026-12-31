import { useId, useState, type ReactNode } from "react";
import { HiInformationCircle } from "react-icons/hi";

interface Props {
  title: string;
  children: ReactNode;
  align?: "left" | "center" | "right";
}

const alignmentClasses = {
  left: "left-0",
  center: "left-1/2 -translate-x-1/2",
  right: "right-0",
} as const;

export const InfoTip = ({ title, children, align = "center" }: Props) => {
  const tooltipId = useId();
  const [touchOpen, setTouchOpen] = useState(false);

  return (
    <span
      className="group relative inline-flex h-6 w-6 shrink-0 cursor-help items-center justify-center rounded focus-visible:ring-1 focus-visible:ring-blue-400 focus-visible:outline-none"
      tabIndex={0}
      aria-describedby={tooltipId}
      aria-label={title}
      onTouchStart={() => setTouchOpen(true)}
      onBlur={() => setTouchOpen(false)}
    >
      <HiInformationCircle className="h-3.5 w-3.5 text-gray-500 transition-colors group-focus-within:text-blue-400 group-hover:text-blue-400" />
      <span
        id={tooltipId}
        role="tooltip"
        className={`absolute top-full z-50 mt-1 ${touchOpen ? "block" : "hidden group-focus-within:block group-hover:block"} w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal text-gray-300 normal-case shadow-xl ${alignmentClasses[align]}`}
      >
        <span className="mb-1 block border-b border-gray-800 pb-1 font-semibold text-white">
          {title}
        </span>
        <span className="block space-y-1.5">{children}</span>
      </span>
    </span>
  );
};
