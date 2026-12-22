import api from "@/lib/axios";
import type { PageResponse } from "@/types/category";

export type OrderStatus = "PENDING_PAYMENT" | "PAID" | "CANCELLED";

export interface OrderLine {
  id: number;
  productId: number;
  productName: string;
  unitPrice: number;
  sourceAvailable: boolean;
}

export interface Order {
  id: number;
  orderCode: string;
  customerId: number;
  customerName: string | null;
  customerEmail: string | null;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
  items: OrderLine[];
}

export interface EmployeeOrder {
  orderItemId: number;
  orderId: number;
  orderCode: string;
  customerName: string | null;
  productId: number;
  productName: string;
  unitPrice: number;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminReport {
  paidRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  paidOrders: number;
  cancelledOrders: number;
  totalUsers: number;
  productsSold: number;
}

export async function createOrder(productIds: number[]): Promise<Order> {
  const response = await api.post<Order>("/orders", { productIds });
  return response.data;
}

export async function getOrder(id: number): Promise<Order> {
  const response = await api.get<Order>(`/orders/${id}`);
  return response.data;
}

export async function getMyOrders(params: {
  status?: string;
  page: number;
  size: number;
}): Promise<PageResponse<Order>> {
  const response = await api.get<PageResponse<Order>>("/orders", { params });
  return response.data;
}

export async function getEmployeeOrders(params: {
  page: number;
  size: number;
}): Promise<PageResponse<EmployeeOrder>> {
  const response = await api.get<PageResponse<EmployeeOrder>>("/employee/orders", { params });
  return response.data;
}

export async function payOrderDemo(id: number): Promise<Order> {
  const response = await api.post<Order>(`/orders/${id}/demo-payment`);
  return response.data;
}

export async function getAdminOrders(params: {
  keyword?: string;
  from?: string;
  to?: string;
  status?: OrderStatus;
  page: number;
  size: number;
}): Promise<PageResponse<Order>> {
  const response = await api.get<PageResponse<Order>>("/admin/orders", { params });
  return response.data;
}

export async function getAdminReport(): Promise<AdminReport> {
  const response = await api.get<AdminReport>("/admin/reports");
  return response.data;
}

export type Sales = {
  days: { date: string; orders: number; paid: number; pending: number; cancelled: number; revenue: number }[];
  top: { id: number; name: string; sold: number }[];
  productsSold: number;
  totalUsers: number;
};
export async function getSales(from: string, to: string) {
  return (await api.get<Sales>("/admin/reports/sales", { params: { from, to } })).data;
}
