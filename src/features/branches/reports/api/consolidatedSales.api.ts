import { http } from "@/shared/api/http";
import { toApiDateRange } from "@/utils/date.utils";
import type { CategoryCostDTO, CategorySalesDTO } from "./salesReports.api";

export interface ConsolidatedSummaryDTO {
  totalSales: number;
  realTickets: number;
  totalUnits: number | null;
  totalTickets: number | null;
  totalSlaughtered: number | null;
  totalChickenTickets: number | null;
  ticketsWithComplements: number | null;
  avgChickenOnlyTicketValue: number | null;
  avgFullTicketValue: number | null;
  attachRate: number | null;
  avgTicket: number | null;
  mermaQuantity: number | null;
  mermaLossQuantity: number | null;
}

export interface ConsolidatedDailySalesDTO {
  day: string;
  totalSales: number | null;
  totalTickets: number | null;
  realTickets: number;
}

export interface BranchSalesSummaryDTO {
  branchId: number;
  branchName: string;
  totalSales: number;
  chickenSales?: number;
  totalTickets: number;
  realTickets: number;
  avgTicket: number;
  totalSlaughtered: number;
  mermaQuantity: number;
  totalChickenTickets: number;
  ticketsWithComplements: number;
  attachRate: number;
  daysWithReport: number;
}

export interface ConsolidatedSalesReportDTO {
  summary: ConsolidatedSummaryDTO;
  previousSummary: ConsolidatedSummaryDTO | null;
  branchSummary: BranchSalesSummaryDTO[];
  previousBranchSummary: BranchSalesSummaryDTO[];
  dailySales: ConsolidatedDailySalesDTO[];
  categories: CategorySalesDTO[];
  categoryCosts: CategoryCostDTO[];
}

export const fetchConsolidatedSalesReport = async (
  branchIds: number[],
  start: Date,
  end: Date,
) => {
  const range = toApiDateRange(start, end);
  const params = new URLSearchParams();
  branchIds.forEach((id) => params.append("branchIds", id.toString()));
  params.append("startDate", range.startDate);
  params.append("endDate", range.endDate);
  params.append("compare", "true");

  const { data } = await http.get<ConsolidatedSalesReportDTO>(
    `/api/reports/sales/consolidated?${params.toString()}`,
  );
  return data;
};
