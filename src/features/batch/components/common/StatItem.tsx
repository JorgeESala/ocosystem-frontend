import React from "react";
import {
  MetricHelpIcon,
  MetricTooltip,
  type MetricHelpContent,
} from "./MetricHelp";

interface StatItemProps {
  label: string;
  value: React.ReactNode;
  className?: string;
  help?: MetricHelpContent;
}

export const StatItem: React.FC<StatItemProps> = ({
  label,
  value,
  className,
  help,
}) => {
  const body = (
    <>
      <span className="flex items-center gap-1 text-[10px] tracking-wider text-gray-500 uppercase">
        {label}
        {help && <MetricHelpIcon />}
      </span>
      <span className={`font-medium ${className || "text-white"}`}>
        {value}
      </span>
    </>
  );

  return (
    <div className="flex flex-col border-r border-gray-700 last:border-r-0">
      {help ? (
        <MetricTooltip help={help}>{body}</MetricTooltip>
      ) : (
        <div className="flex flex-col pr-4">{body}</div>
      )}
    </div>
  );
};
