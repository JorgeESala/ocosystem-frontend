import { Button, Datepicker, Label, TextInput } from "flowbite-react";
import { HiSearch } from "react-icons/hi";
import BranchMultiSelect from "@/components/BranchMultiSelect";
import type { Branch } from "@/features/branches/branch/types";
import type { ExpenseCategoryDTO } from "../types";
import { selectableExpenseCategories } from "../utils/expense-category-options";
import ExpenseCategoryMultiSelect from "./ExpenseCategoryMultiSelect";

interface BranchExpensesFiltersProps {
  branches: Branch[];
  selectedBranchIds: number[];
  onSelectedBranchIdsChange: (ids: number[]) => void;
  startDate: Date | null;
  endDate: Date | null;
  onStartDateChange: (date: Date | null) => void;
  onEndDateChange: (date: Date | null) => void;
  expenseCategories: ExpenseCategoryDTO[];
  selectedCategoryIds: number[];
  onSelectedCategoryIdsChange: (ids: number[]) => void;
  motivoSearch: string;
  onMotivoSearchChange: (value: string) => void;
  onClear: () => void;
}

export default function BranchExpensesFilters({
  branches,
  selectedBranchIds,
  onSelectedBranchIdsChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  expenseCategories,
  selectedCategoryIds,
  onSelectedCategoryIdsChange,
  motivoSearch,
  onMotivoSearchChange,
  onClear,
}: BranchExpensesFiltersProps) {
  const hasCategories =
    selectableExpenseCategories(expenseCategories).length > 0;

  return (
    <section className="rounded-3xl border border-slate-700/80 bg-slate-950/95 p-4 shadow-lg lg:sticky lg:top-[51px] lg:z-40 lg:backdrop-blur">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[minmax(180px,1fr)_140px_140px_minmax(150px,190px)_minmax(140px,180px)_auto] xl:items-end">
        <BranchMultiSelect
          branches={branches}
          selected={selectedBranchIds}
          onChange={onSelectedBranchIdsChange}
        />

        <div>
          <Label className="text-xs">Inicio</Label>
          <Datepicker
            language="es-MX"
            value={startDate}
            onChange={onStartDateChange}
          />
        </div>

        <div>
          <Label className="text-xs">Fin</Label>
          <Datepicker
            language="es-MX"
            value={endDate}
            onChange={onEndDateChange}
            minDate={startDate ?? undefined}
          />
        </div>

        {hasCategories && (
          <ExpenseCategoryMultiSelect
            categories={expenseCategories}
            selected={selectedCategoryIds}
            onChange={onSelectedCategoryIdsChange}
          />
        )}

        <div>
          <Label className="text-xs" htmlFor="motivo-search">
            Motivo
          </Label>
          <TextInput
            id="motivo-search"
            icon={HiSearch}
            placeholder="Ej. plumas"
            value={motivoSearch}
            onChange={(e) => onMotivoSearchChange(e.target.value)}
          />
        </div>

        <div className="flex justify-end">
          <Button color="gray" size="sm" onClick={onClear}>
            Limpiar
          </Button>
        </div>
      </div>
    </section>
  );
}
