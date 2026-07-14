import { describe, expect, it, vi } from "vitest";
import { isTransientAuthError, withTransientRetry } from "./authRequest";

describe("auth request resilience", () => {
  it("retries one transient timeout and returns the successful result", async () => {
    const operation = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("[AUTH] step timeout (5000ms)"))
      .mockResolvedValueOnce("authorized");

    await expect(withTransientRetry(operation, { delayMs: 0 })).resolves.toBe("authorized");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("does not retry authorization or permission errors", async () => {
    const operation = vi
      .fn<() => Promise<string>>()
      .mockRejectedValue(new Error("permission denied for company"));

    await expect(withTransientRetry(operation, { delayMs: 0 })).rejects.toThrow("permission denied");
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("recognizes browser and network failures as transient", () => {
    expect(isTransientAuthError(new Error("Failed to fetch"))).toBe(true);
    expect(isTransientAuthError({ message: "NetworkError" })).toBe(true);
    expect(isTransientAuthError(new Error("JWT expired"))).toBe(false);
  });
});
