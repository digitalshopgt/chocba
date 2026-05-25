export type UserRole = 'ADMIN' | 'EMPLOYEE';

export type VehicleType = 'SEDAN' | 'CAMIONETA_SUV' | 'PICKUP' | 'MOTO' | 'MICROBUS' | 'CAMION';

export type OrderStatus = 'IN_QUEUE' | 'WASHING' | 'READY' | 'DELIVERED' | 'CANCELLED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'PARTIAL';

export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'CARD_VISA' | 'CARD_MASTERCARD';

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  SEDAN: 'Sedán',
  CAMIONETA_SUV: 'Camioneta / SUV',
  PICKUP: 'Pick-up',
  MOTO: 'Moto',
  MICROBUS: 'Microbús',
  CAMION: 'Camión',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  IN_QUEUE: 'En Cola',
  WASHING: 'Lavándose',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  IN_QUEUE: 'bg-yellow-100 text-yellow-800',
  WASHING: 'bg-blue-100 text-blue-800',
  READY: 'bg-green-100 text-green-800',
  DELIVERED: 'bg-gray-100 text-gray-600',
  CANCELLED: 'bg-red-100 text-red-700',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  BANK_TRANSFER: 'Transferencia Bancaria',
  CARD_VISA: 'Tarjeta Visa',
  CARD_MASTERCARD: 'Tarjeta Mastercard',
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  type: VehicleType;
  brand?: string;
  color: string;
  ownerName?: string;
  ownerPhone?: string;
}

export interface ServicePrice {
  id: string;
  serviceId: string;
  vehicleType: VehicleType;
  priceNoTax: number;
  priceWithTax: number;
  isActive: boolean;
}

export interface Service {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  prices: ServicePrice[];
}

export interface OrderItem {
  id: string;
  serviceId: string;
  quantity: number;
  unitPrice: number;
  taxAmount: number;
  total: number;
  service: { name: string };
}

export interface OrderEmployee {
  employeeId: string;
  employee: { id: string; name: string };
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  subtotal: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  change: number;
  notes?: string;
  vehicle: Vehicle;
  items: OrderItem[];
  employees: OrderEmployee[];
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  deliveredAt?: string;
}

export interface DashboardSummary {
  sales: {
    today: { total: number; count: number };
    week: { total: number; count: number };
    month: { total: number; count: number };
  };
  live: {
    inQueue: number;
    washing: number;
    ready: number;
    totalToday: number;
  };
  topServices: Array<{ serviceName: string; count: number; revenue: number }>;
  recentOrders: Order[];
}
