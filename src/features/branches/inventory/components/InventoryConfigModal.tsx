import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Spinner,
  TextInput,
} from "flowbite-react";
import { InfoTip } from "@/components/InfoTip";
import {
  useInventoryConfig,
  useUpdateInventoryConfig,
} from "../api/inventory.queries";
import {
  InventoryMaxDaysHelpContent,
  InventoryThresholdsHelpContent,
} from "./InventoryHelpContent";

interface Props {
  open: boolean;
  onClose: () => void;
}

const numberValue = (value: string): number | null => {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

export default function InventoryConfigModal({ open, onClose }: Props) {
  const { data: config, isLoading } = useInventoryConfig();
  const updateMutation = useUpdateInventoryConfig();
  const [warningPct, setWarningPct] = useState("1");
  const [warningCartons, setWarningCartons] = useState("1");
  const [criticalPct, setCriticalPct] = useState("3");
  const [criticalCartons, setCriticalCartons] = useState("5");
  const [maxDays, setMaxDays] = useState("7");
  const [error, setError] = useState<string | null>(null);
  const configWarningPct = config?.warningPct;
  const configWarningCartons = config?.warningCartons;
  const configCriticalPct = config?.criticalPct;
  const configCriticalCartons = config?.criticalCartons;
  const configMaxDays = config?.maxDaysWithoutCount;

  useEffect(() => {
    if (
      configWarningPct == null ||
      configWarningCartons == null ||
      configCriticalPct == null ||
      configCriticalCartons == null ||
      configMaxDays == null ||
      !open
    ) {
      return;
    }
    setWarningPct(String(configWarningPct));
    setWarningCartons(String(configWarningCartons));
    setCriticalPct(String(configCriticalPct));
    setCriticalCartons(String(configCriticalCartons));
    setMaxDays(String(configMaxDays));
    setError(null);
  }, [
    configWarningPct,
    configWarningCartons,
    configCriticalPct,
    configCriticalCartons,
    configMaxDays,
    open,
  ]);

  const handleSubmit = () => {
    const warningPctValue = numberValue(warningPct);
    const warningCartonsValue = numberValue(warningCartons);
    const criticalPctValue = numberValue(criticalPct);
    const criticalCartonsValue = numberValue(criticalCartons);
    const maxDaysValue = numberValue(maxDays);
    if (
      warningPctValue === null ||
      warningCartonsValue === null ||
      criticalPctValue === null ||
      criticalCartonsValue === null ||
      maxDaysValue === null ||
      !Number.isInteger(maxDaysValue) ||
      maxDaysValue < 1 ||
      warningPctValue > 100 ||
      criticalPctValue > 100
    ) {
      setError(
        "Revisa los valores. Los porcentajes deben estar entre 0 y 100 y los días deben ser un entero mayor a cero.",
      );
      return;
    }
    updateMutation.mutate(
      {
        scope: "EGG",
        warningPct: warningPctValue,
        warningCartons: warningCartonsValue,
        criticalPct: criticalPctValue,
        criticalCartons: criticalCartonsValue,
        maxDaysWithoutCount: maxDaysValue,
      },
      {
        onSuccess: onClose,
        onError: (mutationError: unknown) => {
          const serverMessage = (
            mutationError as {
              response?: { data?: { message?: string } };
            }
          )?.response?.data?.message;
          setError(
            serverMessage ??
              "No se pudo guardar la configuración. Intenta de nuevo.",
          );
        },
      },
    );
  };

  return (
    <Modal show={open} onClose={onClose} size="lg">
      <ModalHeader>Configuración de existencias</ModalHeader>
      <ModalBody className="space-y-4">
        {isLoading && <Spinner />}
        {error && <Alert color="failure">{error}</Alert>}
        <p className="text-sm text-slate-400">
          Los umbrales se comparan contra el estimado. Se usa el mayor entre el
          porcentaje y los casilleros configurados.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <div className="flex items-center gap-1">
              <Label htmlFor="inventory-warning-pct">Advertencia (%)</Label>
              <InfoTip title="Cómo funcionan los umbrales">
                <InventoryThresholdsHelpContent />
              </InfoTip>
            </div>
            <TextInput
              id="inventory-warning-pct"
              type="number"
              min={0}
              step="0.01"
              value={warningPct}
              onChange={(event) => setWarningPct(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="inventory-warning-cartons">
              Advertencia (casilleros)
            </Label>
            <TextInput
              id="inventory-warning-cartons"
              type="number"
              min={0}
              step="0.1"
              value={warningCartons}
              onChange={(event) => setWarningCartons(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="inventory-critical-pct">Crítico (%)</Label>
            <TextInput
              id="inventory-critical-pct"
              type="number"
              min={0}
              step="0.01"
              value={criticalPct}
              onChange={(event) => setCriticalPct(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="inventory-critical-cartons">
              Crítico (casilleros)
            </Label>
            <TextInput
              id="inventory-critical-cartons"
              type="number"
              min={0}
              step="0.1"
              value={criticalCartons}
              onChange={(event) => setCriticalCartons(event.target.value)}
            />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <Label htmlFor="inventory-max-days">Días sin conteo</Label>
              <InfoTip title="Cuándo avisa el sistema">
                <InventoryMaxDaysHelpContent />
              </InfoTip>
            </div>
            <TextInput
              id="inventory-max-days"
              type="number"
              min={1}
              step={1}
              value={maxDays}
              onChange={(event) => setMaxDays(event.target.value)}
            />
          </div>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button onClick={handleSubmit} disabled={updateMutation.isPending}>
          Guardar configuración
        </Button>
        <Button color="light" onClick={onClose}>
          Cancelar
        </Button>
      </ModalFooter>
    </Modal>
  );
}
