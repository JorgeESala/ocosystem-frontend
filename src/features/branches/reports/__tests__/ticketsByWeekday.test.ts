import { describe, expect, it } from "vitest";
import { ticketsByWeekday } from "../utils/ticketsByWeekday";

describe("ticketsByWeekday", () => {
  it("uses total tickets by default and handles missing values", () => {
    const rows = ticketsByWeekday([
      { day: "2026-06-08", totalTickets: 3 },
      { day: "2026-06-09", totalTickets: null },
      { day: "2026-06-10" },
    ]);

    expect(rows.find((row) => row.key === "L")?.tickets).toBe(3);
    expect(rows.find((row) => row.key === "M")?.tickets).toBe(0);
  });
});
