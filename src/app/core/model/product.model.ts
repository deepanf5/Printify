export interface ProductI {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  color: string;
  sizes: string[];
  image: string;
  isFeatured: boolean;
  stock: number;
}
