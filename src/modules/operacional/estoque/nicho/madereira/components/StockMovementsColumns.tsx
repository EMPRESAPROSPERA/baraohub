import { ModuleTableColumn } from "@/core/ui/Layout/module-ui/ModuleDataTable";

export const STOCK_MOVEMENTS_COLUMNS: ModuleTableColumn[] = [
  {
    id: "created_at",
    label: "Data/Hora",
    width: "140px",
    align: "left",
  },
  {
    id: "movement_type",
    label: "Tipo",
    width: "100px",
    align: "left",
  },
  {
    id: "product",
    label: "Produto",
    align: "left",
  },
  {
    id: "quantity",
    label: "Quantidade",
    width: "100px",
    align: "right",
  },
  {
    id: "unit_price",
    label: "Valor Unit.",
    width: "120px",
    align: "right",
  },
  {
    id: "total_amount",
    label: "Total",
    width: "120px",
    align: "right",
  },
  {
    id: "reason",
    label: "Motivo",
    align: "left",
  },
  {
    id: "order_reference",
    label: "Referência",
    align: "left",
  },
  {
    id: "user_id",
    label: "Responsável",
    align: "left",
  },
  {
    id: "actions",
    label: "",
    width: "48px",
    align: "center",
  }
];
