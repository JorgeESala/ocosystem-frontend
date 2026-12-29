import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Datepicker,
  Label,
  Select,
  Spinner,
  TextInput,
} from "flowbite-react";
import { useBranches } from "@/features/branches/branch/branch.queries";
import {
  useBranchBusinessCategories,
  useExpenseCategories,
} from "../api/branch-categories.queries";
import {
  useCreateBranchExpense,
  useUpdateBranchExpense,
} from "../api/branch-expenses.queries";
import type {
  BranchCategoryDTO,
  BranchExpenseRequestDTO,
  BranchExpenseResponseDTO,
} from "../types";
import {
  buildExpenseCategoryGroups,
  selectableExpenseCategories,
} from "../utils/expense-category-options";

interface BranchExpenseFormProps {
  initialData?: BranchExpenseResponseDTO;
  onSaved: (expense: BranchExpenseResponseDTO) => void;
  onCancel: () => void;
}

const toDate = (value?: string) => {
  if (!value) return new Date();
  return new Date(value.includes("T") ? value : `${value}T12:00:00`);
};

const resolveSelectValue = (
  currentId: number | undefined,
  currentName: string | undefined,
  items: Array<{ id: number; name: string }>,
) => {
  if (currentId) return String(currentId);
  if (!currentName) return "";
  const match = items.find((item) => item.name === currentName);
  return match ? String(match.id) : "";
};

const defaultBusinessUnitId = (categories: BranchCategoryDTO[]) => {
  const pollo =
    categories.find(
      (category) => category.name.trim().toLowerCase() === "pollo",
    ) ?? categories.find((category) => category.id === 1);
  const fallback = pollo ?? categories[0];
  return fallback ? String(fallback.id) : "";
};

const EMPTY_BUSINESS_CATEGORIES: BranchCategoryDTO[] = [];

export default function BranchExpenseForm({
  initialData,
  onSaved,
  onCancel,
}: BranchExpenseFormProps) {
  const isEditing = Boolean(initialData);
  const { data: branches = [], isLoading: loadingBranches } = useBranches();
  const { data: expenseCategories = [], isLoading: loadingExpenseCategories } =
    useExpenseCategories();
  const {
    data: businessCategories = EMPTY_BUSINESS_CATEGORIES,
    isLoading: loadingBusinessCategories,
    isError: businessCategoriesError,
  } = useBranchBusinessCategories();
  const { mutate: createExpense, isPending: creating } =
    useCreateBranchExpense();
  const { mutate: updateExpense, isPending: updating } =
    useUpdateBranchExpense();
  const selectableCategories = useMemo(
    () => selectableExpenseCategories(expenseCategories),
    [expenseCategories],
  );
  const categoryGroups = useMemo(
    () => buildExpenseCategoryGroups(expenseCategories),
    [expenseCategories],
  );
  const legacyCategory = useMemo(() => {
    if (!initialData?.expenseCategoryId) return undefined;
    if (
      selectableCategories.some(
        (item) => item.id === initialData.expenseCategoryId,
      )
    ) {
      return undefined;
    }
    const current = expenseCategories.find(
      (item) => item.id === initialData.expenseCategoryId,
    );
    return {
      id: initialData.expenseCategoryId,
      name:
        current?.name ?? initialData.expenseCategoryName ?? "Tipo histórico",
    };
  }, [initialData, expenseCategories, selectableCategories]);

  const [branchId, setBranchId] = useState("");
  const [expenseCategoryId, setExpenseCategoryId] = useState("");
  const [businessUnitCategoryId, setBusinessUnitCategoryId] = useState("");
  const [assignOtherBusinessUnit, setAssignOtherBusinessUnit] = useState(false);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState<Date>(new Date());

  const defaultUnitId = useMemo(
    () => defaultBusinessUnitId(businessCategories),
    [businessCategories],
  );

  useEffect(() => {
    if (initialData) {
      setBranchId(String(initialData.branchId));
      setExpenseCategoryId(
        initialData.expenseCategoryId
          ? String(initialData.expenseCategoryId)
          : "",
      );
      setBusinessUnitCategoryId(
        initialData.businessUnitCategoryId
          ? String(initialData.businessUnitCategoryId)
          : "",
      );
      setAssignOtherBusinessUnit(false);
      setAmount(String(initialData.amount ?? ""));
      setReason(initialData.reason ?? "");
      setDate(toDate(initialData.date));
      return;
    }

    setBranchId("");
    setExpenseCategoryId("");
    setBusinessUnitCategoryId("");
    setAssignOtherBusinessUnit(false);
    setAmount("");
    setReason("");
    setDate(new Date());
  }, [initialData]);

  useEffect(() => {
    if (!initialData || expenseCategoryId) return;
    const resolved = resolveSelectValue(
      initialData.expenseCategoryId,
      initialData.expenseCategoryName,
      selectableCategories,
    );
    if (resolved) setExpenseCategoryId(resolved);
  }, [expenseCategoryId, initialData, selectableCategories]);

  useEffect(() => {
    if (!defaultUnitId) return;
    if (initialData) {
      const resolved = resolveSelectValue(
        initialData.businessUnitCategoryId,
        initialData.businessUnitCategoryName ?? initialData.businessUnitName,
        businessCategories,
      );
      const nextBusinessUnitId = resolved || defaultUnitId;
      setBusinessUnitCategoryId((current) => current || nextBusinessUnitId);
      setAssignOtherBusinessUnit(nextBusinessUnitId !== defaultUnitId);
      return;
    }
    setBusinessUnitCategoryId((current) => current || defaultUnitId);
  }, [businessCategories, defaultUnitId, initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload: BranchExpenseRequestDTO = {
      branchId: Number(branchId),
      expenseCategoryId: Number(expenseCategoryId),
      businessUnitCategoryId: Number(businessUnitCategoryId),
      amount: Number(amount),
      date,
      reason: reason.trim(),
    };

    if (isEditing && initialData) {
      updateExpense(
        { id: initialData.id, payload },
        {
          onSuccess: (saved) => {
            onSaved(saved);
          },
        },
      );
      return;
    }

    createExpense(payload, {
      onSuccess: (saved) => {
        onSaved(saved);
      },
    });
  };

  const isSubmitting = creating || updating;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Sucursal</Label>
        <Select
          required
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          disabled={loadingBranches}
        >
          <option value="">
            {loadingBranches
              ? "Cargando sucursales..."
              : "Selecciona una sucursal"}
          </option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label>Tipo de gasto</Label>
        <Select
          required
          value={expenseCategoryId}
          onChange={(e) => setExpenseCategoryId(e.target.value)}
          disabled={loadingExpenseCategories}
        >
          <option value="">
            {loadingExpenseCategories
              ? "Cargando tipos..."
              : "Selecciona un tipo de gasto"}
          </option>
          {legacyCategory && (
            <optgroup label="Histórico">
              <option value={legacyCategory.id}>
                {legacyCategory.name} (histórico)
              </option>
            </optgroup>
          )}
          {categoryGroups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.options.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="assign-other-business-unit"
            checked={assignOtherBusinessUnit}
            disabled={loadingBusinessCategories}
            onChange={(event) => {
              const checked = event.target.checked;
              setAssignOtherBusinessUnit(checked);
              if (!checked) setBusinessUnitCategoryId(defaultUnitId);
            }}
          />
          <Label htmlFor="assign-other-business-unit">
            Asignar a otra unidad de negocio
          </Label>
        </div>
        {businessCategoriesError && (
          <p className="mt-2 text-xs text-rose-300">
            No se pudieron cargar las unidades de negocio.
          </p>
        )}
        {assignOtherBusinessUnit && (
          <div className="mt-3">
            <Label htmlFor="business-unit-category">Unidad de negocio</Label>
            <Select
              id="business-unit-category"
              required
              value={businessUnitCategoryId}
              onChange={(e) => setBusinessUnitCategoryId(e.target.value)}
              disabled={loadingBusinessCategories}
            >
              <option value="">
                {loadingBusinessCategories
                  ? "Cargando unidades..."
                  : "Selecciona una unidad de negocio"}
              </option>
              {businessCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div>
        <Label>Monto</Label>
        <TextInput
          type="number"
          step="0.01"
          min="0"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      <div>
        <Label>Motivo</Label>
        <TextInput
          type="text"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>

      <div>
        <Label>Fecha</Label>
        <Datepicker
          language="es-MX"
          value={date}
          onChange={(d: Date | null) => setDate(d ?? new Date())}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button color="gray" type="button" onClick={onCancel}>
          Cancelar
        </Button>

        <Button
          type="submit"
          disabled={isSubmitting || !businessUnitCategoryId}
        >
          {isSubmitting ? (
            <div className="flex items-center">
              <Spinner size="sm" className="me-2" light />
              Guardando...
            </div>
          ) : isEditing ? (
            "Actualizar"
          ) : (
            "Guardar"
          )}
        </Button>
      </div>
    </form>
  );
}
