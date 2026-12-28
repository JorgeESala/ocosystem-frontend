import { Fragment } from "react";
import {
  Checkbox,
  Dropdown,
  DropdownHeader,
  DropdownItem,
  Label,
} from "flowbite-react";
import type { ExpenseCategoryDTO } from "../types";
import { buildExpenseCategoryGroups } from "../utils/expense-category-options";

interface ExpenseCategoryMultiSelectProps {
  categories: ExpenseCategoryDTO[];
  selected: number[];
  onChange: (ids: number[]) => void;
}

export default function ExpenseCategoryMultiSelect({
  categories,
  selected,
  onChange,
}: ExpenseCategoryMultiSelectProps) {
  const groups = buildExpenseCategoryGroups(categories);
  const options = groups.flatMap((group) => group.options);
  const allSelected =
    options.length > 0 &&
    selected.length === options.length &&
    options.every((option) => selected.includes(option.id));

  const toggle = (id: number) => {
    onChange(
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected, id],
    );
  };

  const toggleAll = () => {
    if (allSelected) {
      onChange([]);
    } else {
      onChange(options.map((option) => option.id));
    }
  };

  const singleSelected =
    selected.length === 1
      ? options.find((option) => option.id === selected[0])
      : undefined;
  const summary =
    selected.length === 0
      ? "Todos los tipos"
      : selected.length === 1
        ? (singleSelected?.name ?? "1 tipo seleccionado")
        : `${selected.length} tipos seleccionados`;

  return (
    <div className="min-w-44">
      <Label className="mb-2 block text-xs" htmlFor="expense-category-filter">
        Tipo de gasto
      </Label>
      <Dropdown
        placement="bottom-start"
        color="gray"
        dismissOnClick={false}
        className="z-50 max-h-80 w-72 overflow-y-auto"
        renderTrigger={() => (
          <button
            id="expense-category-filter"
            type="button"
            aria-label={`Tipo de gasto: ${summary}`}
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-left text-sm text-white hover:bg-slate-700"
          >
            <span className="truncate">{summary}</span>
            <span aria-hidden="true" className="text-slate-400">
              ▾
            </span>
          </button>
        )}
      >
        <DropdownItem
          className="flex items-center gap-2 border-b border-gray-600"
          onClick={toggleAll}
        >
          <Checkbox
            checked={allSelected}
            onChange={toggleAll}
            onClick={(event) => event.stopPropagation()}
            aria-label="Seleccionar todos"
          />
          <span className="text-sm">Seleccionar todos</span>
        </DropdownItem>
        {groups.map((group) => (
          <Fragment key={group.label}>
            <DropdownHeader className="px-3 pt-2 pb-1 text-xs font-semibold tracking-[0.14em] text-slate-400 uppercase">
              {group.label}
            </DropdownHeader>
            {group.options.map((option) => {
              const checked = selected.includes(option.id);
              return (
                <DropdownItem
                  key={option.id}
                  className="flex cursor-pointer items-center gap-2"
                  onClick={() => toggle(option.id)}
                >
                  <Checkbox
                    checked={checked}
                    onChange={() => toggle(option.id)}
                    onClick={(event) => event.stopPropagation()}
                    aria-label={option.name}
                  />
                  <span>{option.name}</span>
                </DropdownItem>
              );
            })}
          </Fragment>
        ))}
      </Dropdown>
    </div>
  );
}
