import React, { useId } from "react";
import { Tooltip } from "flowbite-react";
import { HiInformationCircle } from "react-icons/hi";

export interface MetricHelpContent {
  title: string;
  placement?: React.ComponentProps<typeof Tooltip>["placement"];
  content: React.ReactNode;
}

interface MetricTooltipProps {
  help: MetricHelpContent;
  children: React.ReactNode;
}

export const MetricTooltip: React.FC<MetricTooltipProps> = ({
  help,
  children,
}) => {
  const helpId = useId();

  return (
    <Tooltip
      content={
        <div className="max-w-xs space-y-1.5 text-left text-gray-100">
          <p className="font-semibold text-white">{help.title}</p>
          <div className="space-y-1 text-xs leading-snug">{help.content}</div>
        </div>
      }
      placement={help.placement ?? "right"}
      style="dark"
      arrow
      theme={{ target: "group flex w-full cursor-help flex-col pr-4" }}
    >
      <>
        <div
          tabIndex={0}
          aria-describedby={helpId}
          className="flex flex-col rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
        >
          {children}
        </div>
        <span id={helpId} className="sr-only">
          {help.title}
        </span>
      </>
    </Tooltip>
  );
};

export const MetricHelpIcon: React.FC<{ className?: string }> = ({
  className,
}) => (
  <HiInformationCircle
    className={`text-gray-500 transition-colors group-focus-within:text-blue-400 group-hover:text-blue-400 ${className ?? ""}`}
    size={11}
    aria-hidden="true"
  />
);
