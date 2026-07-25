import { describe, expect, it } from "vitest";
import { isValidMoveisPrintDocumentId } from "./printDocument";

describe("isValidMoveisPrintDocumentId", () => {
  it.each([
    undefined,
    null,
    "undefined",
    "not-a-uuid",
    "0f8fad5b-d9cb-469f-a165-70867728950",
    "0f8fad5b-d9cb-469f-a165-708677289505-extra",
  ])("rejects invalid print document ids: %s", (id) => {
    expect(isValidMoveisPrintDocumentId(id)).toBe(false);
  });

  it("accepts a canonical UUID", () => {
    expect(isValidMoveisPrintDocumentId("0f8fad5b-d9cb-469f-a165-708677289505")).toBe(true);
  });
});
