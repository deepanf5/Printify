export interface ProductImageAngles {
  front: string;
  back?: string;
  side?: string;
}

export interface ProductI {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  colors: string[];
  sizes: string[];
  image: string;
  images?: ProductImageAngles;
  isFeatured: boolean;
  stock: number;
}

export interface ShirtSelection {
  color?: string;
  size?: string;
}

export type ShirtAngle = 'front' | 'back' | 'side';
