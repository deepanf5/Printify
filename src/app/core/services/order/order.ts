import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OrderI, OrderStatus } from '../../model/customize.model';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/orders';

  getOrders(): Observable<OrderI[]> {
    return this.http.get<OrderI[]>(this.apiUrl);
  }

  getOrderById(id: string): Observable<OrderI> {
    return this.http.get<OrderI>(`${this.apiUrl}/${id}`);
  }

  createOrder(order: OrderI): Observable<OrderI> {
    return this.http.post<OrderI>(this.apiUrl, order);
  }

  updateOrderStatus(id: string, status: OrderStatus): Observable<OrderI> {
    return this.http.patch<OrderI>(`${this.apiUrl}/${id}`, { status });
  }

  deleteOrder(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
