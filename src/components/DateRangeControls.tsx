import { Fragment, useState } from "react";
import { Button, Dropdown, DropdownHeader, DropdownItem } from "flowbite-react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import DateRangePicker from "@/components/DateRangePicker";
import { formatDateRange } from "@/utils/date.utils";
import {
  DATE_RANGE_PRESET_GROUPS,
  DATE_RANGE_PRESET_LABELS,
  findMatchingPreset,
  matchesPreset,
  resolvePreset,
  shiftPresetRange,
  shiftRangeByLength,
  type DateRange,
  type DateRangePresetId,
} from "@/utils/dateRangePresets";

const DEFAULT_PINNED_PRESETS: DateRangePresetId[] = [
  "today",
  "last7",
  "last30",
  "lastMonth",
];

interface Props {
  value: DateRange;
  onChange: (range: DateRange) => void;
  pinnedPresets?: DateRangePresetId[];
  now?: Date;
  className?: string;
}

export default function DateRangeControls({
  value,
  onChange,
  pinnedPresets = DEFAULT_PINNED_PRESETS,
  now = new Date(),
  className = "",
}: Props) {
  const [mode, setMode] = useState<DateRangePresetId | null>(null);
  const matchedPreset = findMatchingPreset(value, now);
  const activePreset =
    mode && matchesPreset(value, mode, now) ? mode : matchedPreset;

  const menuGroups = DATE_RANGE_PRESET_GROUPS.map((group) => ({
    label: group.label,
    ids: group.ids.filter((id) => !pinnedPresets.includes(id)),
  })).filter((group) => group.ids.length > 0);

  const selectPreset = (id: DateRangePresetId) => {
    setMode(id);
    onChange(resolvePreset(id, now));
  };

  const shift = (direction: -1 | 1) => {
    const step = mode ?? matchedPreset;
    if (step && mode === null) {
      setMode(step);
    }

    const next = step
      ? shiftPresetRange(value, step, direction, now)
      : shiftRangeByLength(value, direction, now);

    if (next) {
      onChange(next);
    }
  };

  const nextRange = (() => {
    const step = mode ?? matchedPreset;
    return step
      ? shiftPresetRange(value, step, 1, now)
      : shiftRangeByLength(value, 1, now);
  })();

  const handlePickerChange = (start: Date | null, end: Date | null) => {
    if (!start) return;
    setMode(null);
    onChange({ start, end: end ?? start });
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`}
      data-testid="date-range-presets"
    >
      <div
        className="flex flex-wrap items-center gap-1"
        role="group"
        aria-label="Rangos frecuentes"
      >
        {pinnedPresets.map((id) => (
          <Button
            key={id}
            size="xs"
            color={activePreset === id ? "blue" : "gray"}
            aria-pressed={activePreset === id}
            onClick={() => selectPreset(id)}
          >
            {DATE_RANGE_PRESET_LABELS[id]}
          </Button>
        ))}

        {menuGroups.length > 0 && (
          <Dropdown
            label="Más rangos"
            size="xs"
            color="gray"
            placement="bottom-start"
            dismissOnClick
          >
            {menuGroups.map((group) => (
              <Fragment key={group.label}>
                <DropdownHeader>{group.label}</DropdownHeader>
                {group.ids.map((id) => (
                  <DropdownItem key={id} onClick={() => selectPreset(id)}>
                    {DATE_RANGE_PRESET_LABELS[id]}
                  </DropdownItem>
                ))}
              </Fragment>
            ))}
          </Dropdown>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          size="xs"
          color="gray"
          aria-label="Periodo anterior"
          onClick={() => shift(-1)}
        >
          <HiChevronLeft className="h-4 w-4" aria-hidden />
        </Button>

        <DateRangePicker
          startDate={value.start}
          endDate={value.end}
          onChange={handlePickerChange}
        />

        <Button
          size="xs"
          color="gray"
          aria-label="Periodo siguiente"
          onClick={() => shift(1)}
          disabled={!nextRange}
        >
          <HiChevronRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>

      <p
        className="w-full text-[10px] text-gray-500 italic"
        data-testid="date-range-summary"
      >
        {activePreset ? `${DATE_RANGE_PRESET_LABELS[activePreset]} · ` : ""}
        {formatDateRange(value.start, value.end)}
      </p>
    </div>
  );
}
