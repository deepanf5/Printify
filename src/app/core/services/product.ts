import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { ProductI } from '../model/product.model';

@Service()
export class Product {
  private http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/products';

  getProduct() {
    return this.http.get<ProductI[]>(this.apiUrl);
  }
}
