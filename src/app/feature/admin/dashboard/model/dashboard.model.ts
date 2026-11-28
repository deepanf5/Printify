export interface DashboardOrderI {
  id: string;
  customerName: string;
  total: number;
  status: 'pending' | 'processing' | 'delivered' | 'cancelled';
  createdAt: string;
}

export interface DashboardCustomerI {
  id: string;
  name: string;
  email: string;
}
