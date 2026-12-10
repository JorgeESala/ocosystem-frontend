import { http } from "@/shared/api/http";
import type {
  GenerateRouteOrderSalesDTO,
  GenerateRouteOrderSalesResultDTO,
  PendingOrderBreakdownDTO,
  PendingOrderQuantityDTO,
  RouteOrderDTO,
  RouteOrderSaleCandidateDTO,
  RouteOrderSaveDTO,
  RouteOrderSheetDTO,
} from "../types/routeOrder.types";

const BASE_URL = "/api/v1/route-orders";

export const getRouteOrdersDay = async (
  date: string,
): Promise<RouteOrderSheetDTO[]> => {
  const { data } = await http.get<RouteOrderSheetDTO[]>(`${BASE_URL}/day`, {
    params: { date },
  });
  return data;
};

export const getRouteOrderSheet = async (
  routeId: number,
  date: string,
): Promise<RouteOrderSheetDTO> => {
  const { data } = await http.get<RouteOrderSheetDTO>(BASE_URL, {
    params: { routeId, date },
  });
  return data;
};

export const saveRouteOrder = async (
  payload: RouteOrderSaveDTO,
): Promise<RouteOrderDTO> => {
  const { data } = await http.put<RouteOrderDTO>(BASE_URL, payload);
  return data;
};

export const getRouteOrderSaleCandidates = async (
  date: string,
  batchId?: number | null,
): Promise<RouteOrderSaleCandidateDTO[]> => {
  const { data } = await http.get<RouteOrderSaleCandidateDTO[]>(
    `${BASE_URL}/sale-candidates`,
    { params: { date, batchId: batchId ?? undefined } },
  );
  return data;
};

export const getPendingOrderQuantity = async (
  startDate: string,
  endDate: string,
): Promise<PendingOrderQuantityDTO> => {
  const { data } = await http.get<PendingOrderQuantityDTO>(
    `${BASE_URL}/pending-quantity`,
    { params: { startDate, endDate } },
  );
  return data;
};

export const getPendingOrderBreakdown = async (
  startDate: string,
  endDate: string,
): Promise<PendingOrderBreakdownDTO> => {
  const { data } = await http.get<PendingOrderBreakdownDTO>(
    `${BASE_URL}/pending-quantity/breakdown`,
    { params: { startDate, endDate } },
  );
  return data;
};

export const generateRouteOrderSales = async (
  payload: GenerateRouteOrderSalesDTO,
): Promise<GenerateRouteOrderSalesResultDTO> => {
  const { data } = await http.post<GenerateRouteOrderSalesResultDTO>(
    `${BASE_URL}/sales`,
    payload,
  );
  return data;
};

export const regenerateRouteOrderSales = async (
  orderId: number,
  payload: GenerateRouteOrderSalesDTO,
): Promise<GenerateRouteOrderSalesResultDTO> => {
  const { data } = await http.post<GenerateRouteOrderSalesResultDTO>(
    `${BASE_URL}/${orderId}/regenerate-sales`,
    payload,
  );
  return data;
};

export const createRouteOrderTrip = async (
  orderId: number,
): Promise<RouteOrderDTO> => {
  const { data } = await http.post<RouteOrderDTO>(
    `${BASE_URL}/${orderId}/trip`,
  );
  return data;
};

export const linkRouteOrderTrip = async (
  orderId: number,
  tripId: number,
): Promise<RouteOrderDTO> => {
  const { data } = await http.post<RouteOrderDTO>(
    `${BASE_URL}/${orderId}/link-trip`,
    { tripId },
  );
  return data;
};

export const unlinkRouteOrderTrip = async (
  orderId: number,
): Promise<RouteOrderDTO> => {
  const { data } = await http.delete<RouteOrderDTO>(
    `${BASE_URL}/${orderId}/trip`,
  );
  return data;
};
