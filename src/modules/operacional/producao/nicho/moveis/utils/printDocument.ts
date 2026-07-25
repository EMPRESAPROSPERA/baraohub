const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Print routes accept database UUIDs only. This prevents malformed route
 * parameters (including the literal "undefined") from reaching Supabase.
 */
export const isValidMoveisPrintDocumentId = (value: unknown): value is string => (
  typeof value === "string" && UUID_PATTERN.test(value)
);

export const openMoveisPrintDocument = (path: "delivery" | "work-order", id: unknown) => {
  if (!isValidMoveisPrintDocumentId(id)) return;

  const route = path === "delivery"
    ? `/logistica/entrega/${id}/print`
    : `/producao/os/${id}/print`;

  window.open(route, "_blank");
};
