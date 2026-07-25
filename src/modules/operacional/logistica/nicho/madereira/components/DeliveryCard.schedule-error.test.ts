import { describe, expect, it } from "vitest";
import { getScheduleDeliveryErrorMessage } from "./DeliveryCard";

describe("getScheduleDeliveryErrorMessage", () => {
  it("shows the seller guidance for Móveis planning and release errors", () => {
    expect(
      getScheduleDeliveryErrorMessage(
        new Error("Plano ainda não foi ativado pelo sinal"),
        true,
      ),
    ).toBe("Entrega ainda não foi liberada pelo administrador. Solicite a liberação antes de agendar.");
  });

  it("handles Supabase error objects that are not Error instances", () => {
    expect(
      getScheduleDeliveryErrorMessage(
        { message: "Plano ainda não foi ativado pelo sinal" },
        true,
      ),
    ).toBe("Entrega ainda não foi liberada pelo administrador. Solicite a liberação antes de agendar.");
  });

  it("preserves the original delivery error for Madeiras", () => {
    expect(
      getScheduleDeliveryErrorMessage(
        new Error("Plano ainda não foi ativado pelo sinal"),
        false,
      ),
    ).toBe("Plano ainda não foi ativado pelo sinal");
  });
});
