import { describe, expect, it } from "vitest";
import { RH_DATA_CONTRACT } from "./rhDataContract";

describe("RH Supabase data contract", () => {
  it("uses the production modular views", () => {
    expect(RH_DATA_CONTRACT.candidatesView).toBe("vw_mod_rh_candidatos");
    expect(RH_DATA_CONTRACT.interviewsView).toBe("vw_mod_rh_entrevistas");
  });

  it("scopes RH records by the current hub company", () => {
    expect(RH_DATA_CONTRACT.tenantColumn).toBe("hub_company_id");
  });
});
