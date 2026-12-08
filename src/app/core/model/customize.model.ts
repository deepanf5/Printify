export type OrderStatus = 'Confirmed' | 'Printing' | 'Delivered';
export type OrderMode = 'plain' | 'custom';
export type PrintSide = 'front' | 'back';
export type PaymentMethod = 'UPI' | 'Card' | 'COD';

export interface DesignPlacement {
  logoDataUrl: string | null;
  logoName: string;
  scale: number;
  x: number;
  y: number;
}

export interface CustomDesign {
  front?: DesignPlacement;
  back?: DesignPlacement;
}

export interface OrderI {
  id?: string;
  productId: string;
  productName: string;
  color: string;
  size: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  mode: OrderMode;
  paymentMethod?: PaymentMethod;
  phone?: string;
  design?: CustomDesign;
  status: OrderStatus;
  createdAt: string;
  customerName: string;
  shippingAddress?: string;
}
