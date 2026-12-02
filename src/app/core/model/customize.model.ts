export interface CustomDesign {
  placement: 'front' | 'back';
  text: string;
  textColor: string;
  fontFamily: string;
  fontSize: number;
  logoDataUrl?: string | null;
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
  mode: 'plain' | 'custom';
  design?: CustomDesign;
  status: 'Confirmed' | 'Printing' | 'Delivered';
  createdAt: string;
}
