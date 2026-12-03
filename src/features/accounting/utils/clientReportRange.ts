import { getLastDays, toLocalDateString } from "@/utils/date.utils";

export const recentClientReportRange = () => {
  const range = getLastDays(30);
  return {
    from: toLocalDateString(range.start),
    to: toLocalDateString(range.end),
  };
};
