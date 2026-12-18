import { describe, expect, it } from "vitest";
import { BUSINESSES } from "../business.config";

describe("branches business menu", () => {
  it("includes egg inventory in the branches business unit", () => {
    const branches = BUSINESSES.find((business) => business.key === "BRANCHES");

    expect(branches?.menu).toContainEqual(
      expect.objectContaining({
        to: "existencias",
        label: "Existencias",
        group: "Operación",
      }),
    );
  });

  it("keeps egg inventory out of the egg business unit menu", () => {
    const egg = BUSINESSES.find((business) => business.key === "EGG");

    expect(egg?.menu?.some((item) => item.to === "existencias")).toBe(false);
  });
});
