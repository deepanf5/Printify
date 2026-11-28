import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { forkJoin } from 'rxjs';
import { DashboardCustomerI, DashboardOrderI } from '../model/dashboard.model';
import { ProductI } from '../../../../core/model/product.model';

@Service()
export class DashboardS {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = 'http://localhost:3000';

  getDashboardData() {
    return forkJoin({
      products: this.http.get<ProductI[]>(`${this.apiUrl}/products`),
      orders: this.http.get<DashboardOrderI[]>(`${this.apiUrl}/orders`),
      customers: this.http.get<DashboardCustomerI[]>(`${this.apiUrl}/customers`),
    });
  }
}
