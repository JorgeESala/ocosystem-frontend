import React from "react";
import { Tooltip } from "flowbite-react";
import { HiInformationCircle } from "react-icons/hi";

interface MetricHelpProps {
  title: string;
  ariaLabel?: string;
  placement?: React.ComponentProps<typeof Tooltip>["placement"];
  children: React.ReactNode;
  className?: string;
}

export const MetricHelp: React.FC<MetricHelpProps> = ({
  title,
  ariaLabel,
  placement = "right",
  children,
  className,
}) => (
  <Tooltip
    content={
      <div className="max-w-xs space-y-1.5 text-left text-gray-100">
        <p className="font-semibold text-white">{title}</p>
        <div className="space-y-1 text-xs leading-snug">{children}</div>
      </div>
    }
    placement={placement}
    style="dark"
    arrow
  >
    <HiInformationCircle
      className={`cursor-help text-gray-500 hover:text-blue-400 ${className ?? ""}`}
      size={11}
      aria-label={ariaLabel ?? title}
      role="img"
    />
  </Tooltip>
);
