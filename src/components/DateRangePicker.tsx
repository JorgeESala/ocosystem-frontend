import { Datepicker } from "flowbite-react";

interface DateRangePickerProps {
  startDate?: Date | null;
  endDate?: Date | null;
  onChange?: (start: Date | null, end: Date | null) => void;
}

export default function DateRangePicker({
  startDate = null,
  endDate = null,
  onChange,
}: DateRangePickerProps) {
  const handleStartChange = (date: Date | null) => {
    if (date && endDate && endDate < date) {
      onChange?.(date, date);
    } else {
      onChange?.(date, endDate);
    }
  };

  const handleEndChange = (date: Date | null) => {
    if (date && startDate && date < startDate) {
      onChange?.(startDate, startDate);
    } else {
      onChange?.(startDate, date);
    }
  };

  return (
    <div className="flex flex-wrap gap-4">
      <Datepicker
        language="es-MX"
        labelTodayButton="Hoy"
        labelClearButton="Limpiar"
        value={startDate}
        onChange={handleStartChange}
      />

      <Datepicker
        language="es-MX"
        labelTodayButton="Hoy"
        labelClearButton="Limpiar"
        value={endDate}
        onChange={handleEndChange}
        minDate={startDate ?? undefined}
        theme={{
          popup: {
            root: {
              base: "absolute top-10 right-0 z-50 block pt-2",
            },
          },
        }}
      />
    </div>
  );
}
