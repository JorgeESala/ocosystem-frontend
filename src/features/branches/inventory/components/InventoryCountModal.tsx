import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Datepicker,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Select,
  Textarea,
  TextInput,
} from "flowbite-react";
import { useAuth } from "@/context/AuthContext";
import { InfoTip } from "@/components/InfoTip";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import { stringToDate, toLocalDateString } from "@/utils/date.utils";
import type { Branch } from "../../branch/types";
import type { InventoryCountDTO, InventoryCountPayload } from "../types";
import {
  countedPieces,
  formatCartons,
  parseIntegerInput,
} from "../utils/inventory-format";
import {
  InventoryCountBaseHelpContent,
  InventoryCountPhysicalHelpContent,
  InventoryUnrecordedPurchasesHelpContent,
} from "./InventoryHelpContent";
import {
  useCreateInventoryCount,
  useInventoryPreview,
  useUpdateInventoryCount,
} from "../api/inventory.queries";

interface Props {
  open: boolean;
  branches: Branch[];
  initialCount?: InventoryCountDTO | null;
  defaultBranchId?: number;
  onClose: () => void;
  onSaved: (count: InventoryCountDTO) => void;
}

export default function InventoryCountModal({
  open,
  branches,
  initialCount,
  defaultBranchId,
  onClose,
  onSaved,
}: Props) {
  const { user } = useAuth();
  const userName = user?.name ?? "";
  const firstBranchId = branches[0]?.id ?? null;
  const [branchId, setBranchId] = useState<number | null>(null);
  const [date, setDate] = useState<Date | null>(new Date());
  const [boxes, setBoxes] = useState("0");
  const [cartons, setCartons] = useState("0");
  const [pieces, setPieces] = useState("0");
  const [adjustmentBoxes, setAdjustmentBoxes] = useState("0");
  const [adjustmentCartons, setAdjustmentCartons] = useState("0");
  const [adjustmentPieces, setAdjustmentPieces] = useState("0");
  const [countedBy, setCountedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [zeroConfirmed, setZeroConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createMutation = useCreateInventoryCount();
  const updateMutation = useUpdateInventoryCount();
  const pending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!open) return;
    const line = initialCount?.lines[0];
    setBranchId(initialCount?.branchId ?? defaultBranchId ?? firstBranchId);
    setDate(initialCount ? stringToDate(initialCount.countDate) : new Date());
    setBoxes(String(line?.inputBreakdown?.boxes ?? 0));
    setCartons(String(line?.inputBreakdown?.cartons ?? 0));
    setPieces(String(line?.inputBreakdown?.pieces ?? 0));
    setAdjustmentBoxes(String(line?.purchaseAdjustmentBreakdown?.boxes ?? 0));
    setAdjustmentCartons(
      String(line?.purchaseAdjustmentBreakdown?.cartons ?? 0),
    );
    setAdjustmentPieces(String(line?.purchaseAdjustmentBreakdown?.pieces ?? 0));
    setCountedBy(initialCount?.countedBy ?? userName);
    setNotes(initialCount?.notes ?? "");
    setZeroConfirmed(false);
    setError(null);
  }, [open, initialCount, defaultBranchId, firstBranchId, userName]);

  const countDate = date ? toLocalDateString(date) : "";
  const previewQuery = useInventoryPreview(
    open ? branchId : null,
    open ? countDate || null : null,
  );
  const preview = previewQuery.data;

  const parsedCount = {
    boxes: parseIntegerInput(boxes),
    cartons: parseIntegerInput(cartons),
    pieces: parseIntegerInput(pieces),
  };
  const parsedAdjustment = {
    boxes: parseIntegerInput(adjustmentBoxes),
    cartons: parseIntegerInput(adjustmentCartons),
    pieces: parseIntegerInput(adjustmentPieces),
  };
  const totalPieces = countedPieces({
    boxes: parsedCount.boxes ?? 0,
    cartons: parsedCount.cartons ?? 0,
    pieces: parsedCount.pieces ?? 0,
  });

  const handleSubmit = () => {
    if (branchId === null || !date) {
      setError("Selecciona una sucursal y una fecha");
      return;
    }
    if (
      [parsedCount.boxes, parsedCount.cartons, parsedCount.pieces].some(
        (value) => value === null,
      ) ||
      [
        parsedAdjustment.boxes,
        parsedAdjustment.cartons,
        parsedAdjustment.pieces,
      ].some((value) => value === null)
    ) {
      setError(
        "Las cantidades deben ser números enteros mayores o iguales a cero",
      );
      return;
    }
    if (!countedBy.trim()) {
      setError("Quién contó es obligatorio");
      return;
    }
    if (totalPieces === 0 && !zeroConfirmed) {
      setError("Confirma que no hay huevo en existencia");
      return;
    }

    const payload: InventoryCountPayload = {
      scope: "EGG",
      branchId,
      countDate,
      countedBy: countedBy.trim(),
      notes: notes.trim() || null,
      lines: [
        {
          scope: "EGG",
          categoryId: null,
          displayName: "Huevo",
          baseUnit: "PIECE",
          inputBreakdown: {
            boxes: parsedCount.boxes ?? 0,
            cartons: parsedCount.cartons ?? 0,
            pieces: parsedCount.pieces ?? 0,
          },
          purchaseAdjustmentBreakdown: {
            boxes: parsedAdjustment.boxes ?? 0,
            cartons: parsedAdjustment.cartons ?? 0,
            pieces: parsedAdjustment.pieces ?? 0,
          },
        },
      ],
    };

    const onSuccess = (data: InventoryCountDTO) => {
      onSaved(data);
      onClose();
    };
    const onError = (mutationError: unknown) => {
      const serverMessage = (
        mutationError as {
          response?: { data?: { message?: string } };
        }
      )?.response?.data?.message;
      setError(
        serverMessage ??
          "No se pudo guardar el conteo. Revisa los datos e intenta de nuevo.",
      );
    };

    if (initialCount) {
      updateMutation.mutate(
        {
          id: initialCount.id,
          payload,
          reason: "Corrección desde el panel",
        },
        { onSuccess, onError },
      );
    } else {
      createMutation.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <Modal show={open} onClose={onClose} size="2xl">
      <ModalHeader>
        {initialCount ? "Editar conteo" : "Registrar conteo"}
      </ModalHeader>
      <ModalBody className="space-y-4">
        {error && <Alert color="failure">{error}</Alert>}

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label htmlFor="inventory-branch">Sucursal</Label>
            <Select
              id="inventory-branch"
              value={branchId ?? ""}
              disabled={Boolean(initialCount)}
              onChange={(event) => setBranchId(Number(event.target.value))}
            >
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Fecha</Label>
            <Datepicker
              language="es-MX"
              value={date}
              maxDate={new Date()}
              onChange={setDate}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1">
            <Label>Conteo físico</Label>
            <InfoTip title="¿Qué debo contar?">
              <InventoryCountPhysicalHelpContent />
            </InfoTip>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label htmlFor="inventory-boxes">Cajas</Label>
              <TextInput
                id="inventory-boxes"
                type="number"
                min={0}
                value={boxes}
                onChange={(event) => setBoxes(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="inventory-cartons">Casilleros</Label>
              <TextInput
                id="inventory-cartons"
                type="number"
                min={0}
                value={cartons}
                onChange={(event) => setCartons(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="inventory-pieces">Piezas</Label>
              <TextInput
                id="inventory-pieces"
                type="number"
                min={0}
                value={pieces}
                onChange={(event) => setPieces(event.target.value)}
              />
            </div>
          </div>
          <div className="mt-2 space-y-1 text-sm text-slate-400">
            <p>
              Total contado: <span>{formatCartons(totalPieces)}</span>{" "}
              casilleros
            </p>
            <EggQuantityDisplay totalPieces={totalPieces} />
          </div>
        </div>

        {preview && (
          <div className="space-y-2 rounded border border-slate-700 p-3 text-sm text-slate-300">
            {!preview.hasPreviousCount ? (
              <p className="flex items-center gap-1">
                Este será el conteo base. La diferencia se calculará a partir
                del siguiente conteo.
                <InfoTip title="Conteo base" align="left">
                  <InventoryCountBaseHelpContent />
                </InfoTip>
              </p>
            ) : (
              <>
                <p>
                  Recepciones registradas:{" "}
                  <span>{formatCartons(preview.recordedReceiptPieces)}</span>{" "}
                  casilleros
                </p>
                <p>
                  Ventas del periodo:{" "}
                  <span>{formatCartons(preview.soldPieces)}</span> casilleros
                </p>
                <p>
                  Merma: <span>{formatCartons(preview.mermaPieces)}</span>{" "}
                  casilleros
                </p>
                {!preview.hasPurchases && (
                  <p className="text-amber-300">
                    No hay recepciones registradas en el periodo. Puedes
                    capturar compras no registradas.
                  </p>
                )}
                {!preview.dataComplete && (
                  <Alert color="warning">
                    Faltan reportes de ventas en el periodo. La diferencia se
                    marcará como datos incompletos.
                  </Alert>
                )}
              </>
            )}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-300">
          <Checkbox
            id="inventory-zero"
            checked={zeroConfirmed}
            onChange={(event) => setZeroConfirmed(event.target.checked)}
          />
          Confirmo que no hay huevo en existencia
        </label>

        <div>
          <div className="flex items-center gap-1">
            <Label>Compras no registradas</Label>
            <InfoTip title="¿Qué son las compras no registradas?" align="left">
              <InventoryUnrecordedPurchasesHelpContent />
            </InfoTip>
          </div>
          <p className="mb-2 text-xs text-slate-400">
            Compras del periodo que no quedaron en Recepción. Se suman al conteo
            anterior para calcular la diferencia.
          </p>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label htmlFor="inventory-adjustment-boxes">
                Cajas no registradas
              </Label>
              <TextInput
                id="inventory-adjustment-boxes"
                type="number"
                min={0}
                value={adjustmentBoxes}
                onChange={(event) => setAdjustmentBoxes(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="inventory-adjustment-cartons">
                Casilleros no registrados
              </Label>
              <TextInput
                id="inventory-adjustment-cartons"
                type="number"
                min={0}
                value={adjustmentCartons}
                onChange={(event) => setAdjustmentCartons(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="inventory-adjustment-pieces">
                Piezas no registradas
              </Label>
              <TextInput
                id="inventory-adjustment-pieces"
                type="number"
                min={0}
                value={adjustmentPieces}
                onChange={(event) => setAdjustmentPieces(event.target.value)}
              />
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="inventory-counted-by">Quién contó</Label>
          <TextInput
            id="inventory-counted-by"
            value={countedBy}
            onChange={(event) => setCountedBy(event.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="inventory-notes">Notas</Label>
          <Textarea
            id="inventory-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
          />
        </div>
      </ModalBody>
      <ModalFooter>
        <Button onClick={handleSubmit} disabled={pending}>
          {pending ? "Guardando..." : "Guardar conteo"}
        </Button>
        <Button color="light" onClick={onClose}>
          Cancelar
        </Button>
      </ModalFooter>
    </Modal>
  );
}
