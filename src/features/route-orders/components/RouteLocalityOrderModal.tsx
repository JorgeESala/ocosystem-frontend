import { useEffect, useRef, useState } from "react";
import {
  Button,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from "flowbite-react";
import { HiChevronDown, HiChevronUp } from "react-icons/hi";
import type { RouteDetailLocality } from "@/core/api/route/route.api";

interface Props {
  open: boolean;
  routeName: string;
  localities: RouteDetailLocality[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (localityIds: number[]) => void;
}

export const RouteLocalityOrderModal: React.FC<Props> = ({
  open,
  routeName,
  localities,
  isSaving,
  onClose,
  onSave,
}) => {
  const [order, setOrder] = useState<number[]>([]);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setOrder(localities.map((locality) => locality.id));
    }
    wasOpen.current = open;
  }, [open, localities]);

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    setOrder((previous) => {
      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const nameOf = (id: number) =>
    localities.find((locality) => locality.id === id)?.name ?? `#${id}`;

  return (
    <Modal show={open} onClose={onClose} size="md">
      <ModalHeader>Orden de localidades</ModalHeader>
      <ModalBody>
        <div className="space-y-3">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Define el orden de visita de las localidades para la ruta{" "}
            <span className="font-medium text-gray-700 dark:text-gray-200">
              {routeName}
            </span>
            .
          </p>
          <div className="space-y-1.5">
            {order.map((id, index) => (
              <div
                key={id}
                data-testid={`locality-order-${id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <span className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700 dark:bg-blue-900/50 dark:text-blue-200">
                    {index + 1}
                  </span>
                  <span className="font-medium text-gray-800 dark:text-gray-100">
                    {nameOf(id)}
                  </span>
                </span>
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0 || isSaving}
                    aria-label={`Mover ${nameOf(id)} arriba`}
                    className="rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-gray-700 dark:hover:text-white"
                  >
                    <HiChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === order.length - 1 || isSaving}
                    aria-label={`Mover ${nameOf(id)} abajo`}
                    className="rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-800 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-gray-700 dark:hover:text-white"
                  >
                    <HiChevronDown size={14} />
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
      </ModalBody>
      <ModalFooter>
        <Button color="gray" onClick={onClose} disabled={isSaving}>
          Cancelar
        </Button>
        <Button
          color="blue"
          onClick={() => onSave(order)}
          disabled={isSaving || order.length === 0}
        >
          {isSaving ? "Guardando..." : "Guardar orden"}
        </Button>
      </ModalFooter>
    </Modal>
  );
};
