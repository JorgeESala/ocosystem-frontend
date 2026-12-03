import {
  Alert,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Label,
  Select,
  TextInput,
  Textarea,
  Datepicker,
} from "flowbite-react";
import { useEffect, useState } from "react";
import { useAccountingEntities } from "@/features/accounting/api/accounting-entities.queries";
import { useCreateAccountsPayable } from "@/features/accounting/api/accounts-payable.queries";
import { formatAccountingEntityLabel } from "@/features/live-chicken/accounting/accounts-payable/utils/entityLabel";
import { formatDateToISO } from "@/utils/date.utils";
import { useSolicitors } from "@/features/accounting/api/solicitor.queries";
import type { AccountingEntityType } from "@/features/accounting/types/accounting-entity.types";
import type { AccountsPayableResponse } from "@/features/live-chicken/accounting/accounts-payable/types";
import { extractErrorMessage } from "../utils/errorMessage";

interface Props {
  open: boolean;
  onClose: () => void;
  creditorTypeFilter?: AccountingEntityType;
  debtorTypeFilter?: AccountingEntityType;
  initialCreditorId?: number;
  initialDebtorId?: number;
  onCreated?: (account: AccountsPayableResponse) => void;
}

export const CreateAccountsPayableModal = ({
  open,
  onClose,
  creditorTypeFilter,
  debtorTypeFilter,
  initialCreditorId,
  initialDebtorId,
  onCreated,
}: Props) => {
  const { data: entities, isLoading } = useAccountingEntities();
  const createMutation = useCreateAccountsPayable();
  const { data: solicitors } = useSolicitors();
  const [creditorId, setCreditorId] = useState<number | undefined>(
    initialCreditorId,
  );
  const [debtorId, setDebtorId] = useState<number | undefined>(initialDebtorId);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [solicitorId, setSolicitorId] = useState<number>();
  const [debtDate, setDate] = useState<Date | null>(new Date());

  useEffect(() => {
    if (open) {
      setCreditorId(initialCreditorId);
      setDebtorId(initialDebtorId);
      setAmount("");
      setNote("");
      setSolicitorId(undefined);
      setDate(new Date());
    }
  }, [open, initialCreditorId, initialDebtorId]);

  const selectedCreditor = entities?.find((e) => e.id === creditorId);
  const isSupplier = selectedCreditor?.entityType === "SUPPLIER";
  const creditorOptions = creditorTypeFilter
    ? entities?.filter((e) => e.entityType === creditorTypeFilter)
    : entities;
  const debtorOptions = debtorTypeFilter
    ? entities?.filter((e) => e.entityType === debtorTypeFilter)
    : entities;

  const handleSubmit = () => {
    if (!creditorId || !debtorId || !amount) return;

    const creditor = entities?.find((e) => e.id === creditorId);
    const debtor = entities?.find((e) => e.id === debtorId);

    if (!creditor || !debtor) return;
    if (!debtDate) return;
    createMutation.mutate(
      {
        creditorType: creditor.entityType,
        creditorEntityId: creditor.id,
        debtorType: debtor.entityType,
        debtorEntityId: debtor.id,
        solicitorId: solicitorId ? Number(solicitorId) : undefined,
        sourceType: "ADJUSTMENT",
        amount: Number(amount),
        note,
        date: formatDateToISO(debtDate),
      },
      {
        onSuccess: (response) => {
          onCreated?.(response.data);
          onClose();
        },
      },
    );
  };
  const handleCreditorChange = (id: number) => {
    setCreditorId(id);
    setSolicitorId(undefined);
  };

  return (
    <Modal show={open} onClose={onClose}>
      <ModalHeader>Crear cuenta</ModalHeader>

      <ModalBody>
        <div className="space-y-4">
          {createMutation.isError && (
            <Alert color="failure">
              {extractErrorMessage(createMutation.error)}
            </Alert>
          )}

          {/* Creditor */}
          <div>
            <Label>Entidad que otorga el crédito</Label>
            <Select
              value={creditorId ?? ""}
              onChange={(e) => handleCreditorChange(Number(e.target.value))}
              disabled={isLoading}
            >
              <option value="">Selecciona entidad</option>
              {creditorOptions?.map((e) => (
                <option key={e.id} value={e.id}>
                  {formatAccountingEntityLabel(e)}
                </option>
              ))}
            </Select>
          </div>

          {/* Debtor */}
          <div>
            <Label>Entidad que debe</Label>
            <Select
              value={debtorId ?? ""}
              onChange={(e) => setDebtorId(Number(e.target.value))}
              disabled={isLoading}
            >
              <option value="">Selecciona entidad</option>
              {debtorOptions?.map((e) => (
                <option key={e.id} value={e.id}>
                  {formatAccountingEntityLabel(e)}
                </option>
              ))}
            </Select>
          </div>

          {/* Solicitor */}
          {isSupplier && (
            <div>
              <Label>Solicitante</Label>
              <Select
                value={solicitorId ?? ""}
                onChange={(e) => setSolicitorId(Number(e.target.value))}
              >
                <option value="">Selecciona una entidad</option>
                {solicitors?.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div>
            <Label>Fecha de la cuenta</Label>
            <Datepicker
              required
              value={debtDate ?? undefined}
              onChange={(date) => setDate(date)}
              language="es-MX"
            />
          </div>
          {/* Amount */}
          <div>
            <Label>Monto</Label>
            <TextInput
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          {/* note */}
          <div>
            <Label>Notas (opcional)</Label>
            <Textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      </ModalBody>

      <ModalFooter>
        <Button color="gray" onClick={onClose}>
          Cancelar
        </Button>
        <Button onClick={handleSubmit} disabled={createMutation.isPending}>
          Crear cuenta
        </Button>
      </ModalFooter>
    </Modal>
  );
};
