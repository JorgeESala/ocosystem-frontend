import { formatDateToISO, getLastDays } from "@/utils/date.utils";

export const recentClientReportRange = () => {
  const range = getLastDays(30);
  return {
    from: formatDateToISO(range.start),
    to: formatDateToISO(range.end),
  };
};
