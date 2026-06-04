import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const catalogoPath = join(
  process.cwd(),
  "src/modules/operacional/catalogo/nicho/madereira/pages/Catalogo.tsx"
);
const source = readFileSync(catalogoPath, "utf8");

describe("Catalogo destructive catalog cleanup safety", () => {
  it("does not expose the global catalog cleanup action", () => {
    expect(source).not.toContain("Limpar Base de Catálogo");
    expect(source).not.toContain("handleClearCatalog");
  });

  it("does not call the global catalog cleanup rpc", () => {
    expect(source).not.toContain("rpc_clear_catalog");
  });
});
