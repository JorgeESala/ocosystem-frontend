import { describe, expect, it } from "vitest";
import {
  findMatchingPreset,
  resolvePreset,
  shiftPresetRange,
  shiftRangeByLength,
  type DateRange,
} from "../dateRangePresets";

const at = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day, 12, 0, 0, 0);

const NOW = at(2026, 12, 2);

const tuple = (date: Date) => [
  date.getFullYear(),
  date.getMonth() + 1,
  date.getDate(),
];

const expectRange = (
  range: DateRange | null,
  start: [number, number, number],
  end: [number, number, number],
) => {
  expect(range).not.toBeNull();
  expect(tuple(range!.start)).toEqual(start);
  expect(tuple(range!.end)).toEqual(end);
};

describe("resolvePreset", () => {
  it("resolves rolling day ranges inclusively", () => {
    expectRange(resolvePreset("today", NOW), [2026, 12, 2], [2026, 12, 2]);
    expectRange(resolvePreset("last7", NOW), [2026, 11, 26], [2026, 12, 2]);
    expectRange(resolvePreset("last14", NOW), [2026, 11, 19], [2026, 12, 2]);
    expectRange(resolvePreset("last30", NOW), [2026, 11, 3], [2026, 12, 2]);
    expectRange(resolvePreset("last90", NOW), [2026, 9, 4], [2026, 12, 2]);
  });

  it("resolves weeks from Monday to Sunday", () => {
    expectRange(resolvePreset("thisWeek", NOW), [2026, 11, 30], [2026, 12, 2]);
    expectRange(resolvePreset("lastWeek", NOW), [2026, 11, 23], [2026, 11, 29]);

    const monday = at(2026, 11, 30);
    expectRange(
      resolvePreset("thisWeek", monday),
      [2026, 11, 30],
      [2026, 11, 30],
    );
    expectRange(
      resolvePreset("lastWeek", monday),
      [2026, 11, 23],
      [2026, 11, 29],
    );
  });

  it("resolves full previous calendar months across year and month ends", () => {
    expectRange(resolvePreset("thisMonth", NOW), [2026, 12, 1], [2026, 12, 2]);
    expectRange(resolvePreset("lastMonth", NOW), [2026, 11, 1], [2026, 11, 30]);
    expectRange(
      resolvePreset("lastMonth", at(2026, 1, 5)),
      [2025, 12, 1],
      [2025, 12, 31],
    );
    expectRange(
      resolvePreset("lastMonth", at(2028, 3, 31)),
      [2028, 2, 1],
      [2028, 2, 29],
    );
  });
});

describe("shiftPresetRange", () => {
  it("moves rolling ranges by their own length", () => {
    expectRange(
      shiftPresetRange(resolvePreset("last7", NOW), "last7", -1, NOW),
      [2026, 11, 19],
      [2026, 11, 25],
    );
    expect(
      shiftPresetRange(resolvePreset("last7", NOW), "last7", 1, NOW),
    ).toBeNull();
    expectRange(
      shiftPresetRange(resolvePreset("today", NOW), "today", -1, NOW),
      [2026, 12, 1],
      [2026, 12, 1],
    );
    expect(
      shiftPresetRange(resolvePreset("today", NOW), "today", 1, NOW),
    ).toBeNull();
  });

  it("moves weeks by seven days and clamps the current week", () => {
    expectRange(
      shiftPresetRange(resolvePreset("lastWeek", NOW), "lastWeek", -1, NOW),
      [2026, 11, 16],
      [2026, 11, 22],
    );
    expectRange(
      shiftPresetRange(resolvePreset("lastWeek", NOW), "lastWeek", 1, NOW),
      [2026, 11, 30],
      [2026, 12, 2],
    );
    expectRange(
      shiftPresetRange(resolvePreset("thisWeek", NOW), "thisWeek", -1, NOW),
      [2026, 11, 23],
      [2026, 11, 29],
    );
    expect(
      shiftPresetRange(resolvePreset("thisWeek", NOW), "thisWeek", 1, NOW),
    ).toBeNull();
  });

  it("moves months by calendar month", () => {
    expectRange(
      shiftPresetRange(resolvePreset("lastMonth", NOW), "lastMonth", -1, NOW),
      [2026, 10, 1],
      [2026, 10, 31],
    );
    expectRange(
      shiftPresetRange(resolvePreset("lastMonth", NOW), "lastMonth", 1, NOW),
      [2026, 12, 1],
      [2026, 12, 2],
    );
    expectRange(
      shiftPresetRange(resolvePreset("thisMonth", NOW), "thisMonth", -1, NOW),
      [2026, 11, 1],
      [2026, 11, 30],
    );
    expect(
      shiftPresetRange(resolvePreset("thisMonth", NOW), "thisMonth", 1, NOW),
    ).toBeNull();
  });
});

describe("shiftRangeByLength", () => {
  it("moves custom ranges by their inclusive day count", () => {
    const custom = { start: at(2026, 11, 1), end: at(2026, 11, 15) };
    expectRange(
      shiftRangeByLength(custom, -1, NOW),
      [2026, 10, 17],
      [2026, 10, 31],
    );
    expectRange(
      shiftRangeByLength(custom, 1, NOW),
      [2026, 11, 16],
      [2026, 11, 30],
    );
  });

  it("does not move into the future", () => {
    const custom = { start: at(2026, 11, 20), end: at(2026, 12, 2) };
    expect(shiftRangeByLength(custom, 1, NOW)).toBeNull();
  });

  it("still moves backward from a future-ending range", () => {
    const future = { start: at(2026, 12, 5), end: at(2026, 12, 9) };
    expectRange(
      shiftRangeByLength(future, -1, NOW),
      [2026, 11, 30],
      [2026, 12, 4],
    );
    expect(shiftRangeByLength(future, 1, NOW)).toBeNull();
  });

  it("allows moving forward when the shifted end is today with a time", () => {
    const current = {
      start: at(2026, 11, 27),
      end: new Date(2026, 10, 29, 18, 0, 0, 0),
    };
    expectRange(
      shiftRangeByLength(current, 1, NOW),
      [2026, 11, 30],
      [2026, 12, 2],
    );
  });
});

describe("findMatchingPreset", () => {
  it("matches only the exact range resolved for today", () => {
    expect(findMatchingPreset(resolvePreset("last7", NOW), NOW)).toBe("last7");
    expect(
      findMatchingPreset(
        { start: at(2026, 11, 27), end: at(2026, 12, 2) },
        NOW,
      ),
    ).toBeNull();
  });
});
