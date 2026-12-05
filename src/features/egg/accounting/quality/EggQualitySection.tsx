import { useEffect, useMemo, useState } from "react";
import { endOfISOWeek, startOfDay, startOfISOWeek, subDays } from "date-fns";
import DateRangePicker from "@/components/DateRangePicker";
import { EntityMultiSelect } from "@/components/EntityMultiSelect";
import { AccountingErrorAlert } from "@/features/accounting/components/AccountingErrorAlert";
import { formatDateToISO } from "@/utils/date.utils";
import type { DateRange } from "@/utils/dateRangePresets";
import { EggQualitySummaryCards } from "./EggQualitySummaryCards";
import { EggQualityToolbar } from "./EggQualityToolbar";
import { WeeklyEggQualityTable } from "./WeeklyEggQualityTable";
import { useWeeklyEggQuality } from "./egg-quality.queries";
import type { EggCedisOption } from "../utils/eggCedisOptions";

interface Props {
  cedisOptions: EggCedisOption[];
  selectedCedis: number[];
  onCedisChange: (ids: number[]) => void;
}

const snapToFullWeeks = (): DateRange => {
  const end = startOfDay(endOfISOWeek(new Date()));
  const start = startOfISOWeek(subDays(end, 30));
  return { start, end };
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const EggQualitySection = ({
  cedisOptions,
  selectedCedis,
  onCedisChange,
}: Props) => {
  const defaultRange = useMemo(() => snapToFullWeeks(), []);
  const [dateRange, setDateRange] = useState<DateRange>(defaultRange);
  const [supplierId, setSupplierId] = useState<number | null>(null);

  const startIso = formatDateToISO(dateRange.start);
  const endIso = formatDateToISO(dateRange.end);

  const {
    data = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useWeeklyEggQuality(startIso, endIso, selectedCedis);

  useEffect(() => {
    if (
      supplierId != null &&
      !isLoading &&
      !isError &&
      !data.some((row) => row.supplierId === supplierId)
    ) {
      setSupplierId(null);
    }
  }, [data, supplierId, isLoading, isError]);

  const filteredRows =
    supplierId == null
      ? data
      : data.filter((row) => row.supplierId === supplierId);

  const rangeModified = !(
    isSameDay(dateRange.start, defaultRange.start) &&
    isSameDay(dateRange.end, defaultRange.end)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 rounded-lg border border-gray-800 bg-gray-900/50 p-4 lg:flex-row lg:flex-wrap lg:items-end">
        <div className="w-72">
          <EntityMultiSelect
            items={cedisOptions}
            selected={selectedCedis}
            onChange={onCedisChange}
            label="CEDIS de huevo"
            placeholder="Seleccionar CEDIS"
          />
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
              Rango de fechas
            </span>
            <DateRangePicker
              startDate={dateRange.start}
              endDate={dateRange.end}
              onChange={(start, end) => {
                if (start && end) {
                  setDateRange({ start, end });
                }
              }}
            />
          </div>
          {rangeModified && (
            <button
              type="button"
              onClick={() => setDateRange(snapToFullWeeks())}
              className="mb-2 text-xs text-blue-400 hover:underline"
            >
              Restablecer (últimas 5 semanas)
            </button>
          )}
        </div>

        <EggQualityToolbar
          rows={data}
          startDate={startIso}
          endDate={endIso}
          supplierId={supplierId}
          cedisIds={selectedCedis}
          onSupplierChange={setSupplierId}
        />
      </div>

      <p className="text-xs text-gray-500 italic">
        Reporte N-C (nota de crédito) por huevo podrido y roto. Agrupado por
        semana de la remesa, CEDIS y proveedor. El monto se calcula al costo por
        pieza de cada remesa y no genera movimientos contables. El porcentaje
        total se calcula sobre las piezas recibidas de las remesas mostradas.
      </p>

      {isLoading ? (
        <p className="p-6 text-sm text-gray-500">Cargando...</p>
      ) : isError ? (
        <div className="rounded-lg bg-gray-800 p-4 shadow">
          <div className="p-6">
            <AccountingErrorAlert error={error} onRetry={() => refetch()} />
          </div>
        </div>
      ) : (
        <>
          {filteredRows.length > 0 && (
            <EggQualitySummaryCards rows={filteredRows} />
          )}
          <div className="rounded-lg bg-gray-800 p-4 shadow">
            <WeeklyEggQualityTable
              rows={filteredRows}
              selectedStart={startIso}
              selectedEnd={endIso}
              hasSupplierFilter={supplierId != null}
            />
          </div>
        </>
      )}
    </div>
  );
};
