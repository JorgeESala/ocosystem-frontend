import { beforeEach, describe, expect, it, vi } from "vitest";
import { isInternalClientAccount } from "@/core/api/types";

const httpMocks = vi.hoisted(() => ({
  post: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { post: httpMocks.post },
}));

import { createAllyClient } from "../client.api";

describe("createAllyClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("envía el alta de aliado al endpoint correspondiente", async () => {
    httpMocks.post.mockResolvedValue({
      data: { id: 9, name: "Angel", isAlly: true },
    });

    const result = await createAllyClient({ name: "Angel", localityId: 2 });

    expect(httpMocks.post).toHaveBeenCalledWith("/api/v1/clients/ally", {
      name: "Angel",
      localityId: 2,
    });
    expect(result).toEqual({ id: 9, name: "Angel", isAlly: true });
  });

  it("considera a los aliados dentro de las cuentas de clientes internos", () => {
    expect(
      isInternalClientAccount({
        isInternalBranch: false,
        isInternalClient: false,
        isAlly: true,
      }),
    ).toBe(true);
    expect(
      isInternalClientAccount({
        isInternalBranch: false,
        isInternalClient: false,
        isAlly: false,
      }),
    ).toBe(false);
  });
});
