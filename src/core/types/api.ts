export interface PaginationParams {
  page: number;
  pageSize: number;
  search?: string;
  filters?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  data: T[];
  items?: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
