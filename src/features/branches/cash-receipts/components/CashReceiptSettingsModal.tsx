import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Select,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  TextInput,
} from "flowbite-react";
import { extractErrorMessage } from "@/features/accounting/utils/errorMessage";
import type { Branch } from "@/features/branches/branch/types";
import { useUpdateCashReceiptSettings } from "../api/cashReceipts.queries";
import type { CashReceiptMethod, CashReceiptSettings } from "../types";

interface Props {
  open: boolean;
  onClose: () => void;
  branches: Branch[];
  settings: CashReceiptSettings[];
  isLoading: boolean;
  onSaved: () => void;
}

interface Draft {
  method: CashReceiptMethod;
  trackingStart: string;
}

const monthStart = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
};

export default function CashReceiptSettingsModal({
  open,
  onClose,
  branches,
  settings,
  isLoading,
  onSaved,
}: Props) {
  const updateSettings = useUpdateCashReceiptSettings();
  const [draft, setDraft] = useState<Record<number, Draft>>({});
  const [error, setError] = useState<string | null>(null);

  const initialDraft = useMemo(() => {
    const map: Record<number, Draft> = {};
    for (const branch of branches) {
      const setting = settings.find((item) => item.branchId === branch.id);
      map[branch.id] = {
        method: setting?.defaultReceiptMethod ?? "CASH",
        trackingStart: setting?.cashTrackingStartDate ?? monthStart(),
      };
    }
    return map;
  }, [branches, settings]);

  useEffect(() => {
    if (open) {
      setDraft(initialDraft);
      setError(null);
    }
  }, [open, initialDraft]);

  const updateDraft = (branchId: number, next: Partial<Draft>) => {
    setDraft((current) => ({
      ...current,
      [branchId]: {
        ...(current[branchId] ?? {
          method: "CASH",
          trackingStart: monthStart(),
        }),
        ...next,
      },
    }));
  };

  const handleSave = async () => {
    setError(null);
    try {
      const changes = branches.filter((branch) => {
        const original = initialDraft[branch.id];
        const current = draft[branch.id];
        return (
          current &&
          (current.method !== original.method ||
            current.trackingStart !== original.trackingStart)
        );
      });
      if (changes.some((branch) => !draft[branch.id]?.trackingStart)) {
        setError("Indica el inicio de control de cada sucursal.");
        return;
      }
      await Promise.all(
        changes.map((branch) =>
          updateSettings.mutateAsync({
            branchId: branch.id,
            payload: {
              defaultReceiptMethod: draft[branch.id].method,
              cashTrackingStartDate: draft[branch.id].trackingStart,
            },
          }),
        ),
      );
      onSaved();
      onClose();
    } catch (mutationError) {
      setError(extractErrorMessage(mutationError));
    }
  };

  return (
    <Modal show={open} onClose={onClose} size="5xl">
      <ModalHeader>Configurar sucursales</ModalHeader>
      <ModalBody className="space-y-4">
        <p className="text-sm text-slate-400">
          Define la forma habitual de recepción y desde qué fecha se controla el
          dinero pendiente de cada sucursal. La forma se puede cambiar en cada
          recepción.
        </p>
        {error && <Alert color="failure">{error}</Alert>}
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner size="lg" />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeadCell>Sucursal</TableHeadCell>
                  <TableHeadCell>Forma habitual</TableHeadCell>
                  <TableHeadCell>Inicio de control</TableHeadCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {branches.map((branch) => {
                  const current = draft[branch.id] ?? {
                    method: "CASH" as CashReceiptMethod,
                    trackingStart: monthStart(),
                  };
                  return (
                    <TableRow key={branch.id}>
                      <TableCell className="font-medium text-slate-100">
                        {branch.name}
                      </TableCell>
                      <TableCell>
                        <Select
                          sizing="sm"
                          value={current.method}
                          onChange={(event) =>
                            updateDraft(branch.id, {
                              method: event.target.value as CashReceiptMethod,
                            })
                          }
                        >
                          <option value="CASH">Efectivo con chofer</option>
                          <option value="DEPOSIT">Depósito bancario</option>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <TextInput
                          type="date"
                          sizing="sm"
                          value={current.trackingStart}
                          onChange={(event) =>
                            updateDraft(branch.id, {
                              trackingStart: event.target.value,
                            })
                          }
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </ModalBody>
      <ModalFooter>
        <Button color="gray" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          disabled={isLoading || updateSettings.isPending}
        >
          Guardar configuración
        </Button>
      </ModalFooter>
    </Modal>
  );
}
