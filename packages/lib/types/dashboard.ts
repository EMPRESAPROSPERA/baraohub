// Dashboard related types
export interface DashboardMetrics {
  totalSales: number;
  totalOrders: number;
  totalCustomers: number;
  totalRevenue: number;
  salesGrowth: number;
  ordersGrowth: number;
  customersGrowth: number;
  revenueGrowth: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  date?: string;
}

export interface SalesData extends ChartDataPoint {
  revenue: number;
  orders: number;
}

export interface ProductPerformance {
  product_name: string;
  total_sales: number;
  total_revenue: number;
  growth_percentage: number;
}