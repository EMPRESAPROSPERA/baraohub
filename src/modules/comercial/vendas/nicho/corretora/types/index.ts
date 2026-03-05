export interface Quotation {
  id: string;
  number: string;
  client_id: string;
  total_value: number;
  status: 'draft' | 'sent' | 'approved' | 'rejected';
  created_at: string;
}
