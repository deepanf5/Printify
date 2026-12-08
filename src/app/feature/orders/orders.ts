import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OrderService } from '../../core/services/order/order';
import { OrderI } from '../../core/model/customize.model';

export type OrderDateFilter = 'all' | '1m' | '3m';

export interface DesignSide {
  logoDataUrl: string | null;
  logoName: string;
  scale: number;
  x: number;
  y: number;
}

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [],
  styleUrl: './orders.css',
  templateUrl: './orders.html',
})
export class Orders implements OnInit {
  private orderServices = inject(OrderService);
  private destroyRef = inject(DestroyRef);

  orders = signal<OrderI[]>([]);
  dateFilter = signal<OrderDateFilter>('all');
  loading = signal(true);
  error = signal<string | null>(null);

  filteredOrders = computed(() => {
    const filter = this.dateFilter();
    const list = this.orders();

    if (filter === 'all') {
      return list;
    }

    const cutoff = new Date();
    if (filter === '1m') {
      cutoff.setMonth(cutoff.getMonth() - 1);
    } else if (filter === '3m') {
      cutoff.setMonth(cutoff.getMonth() - 3);
    }

    return list.filter((order) => {
      if (!order.createdAt) return false;
      const created = new Date(order.createdAt);
      return !Number.isNaN(created.getTime()) && created >= cutoff;
    });
  });

  ngOnInit(): void {
    this.loadOrders();
  }

  setDateFilter(filter: OrderDateFilter): void {
    this.dateFilter.set(filter);
  }

  loadOrders(): void {
    this.loading.set(true);
    this.error.set(null);

    this.orderServices
      .getOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          const sorted = [...data].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          );
          this.orders.set(sorted);
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Failed to load orders:', err);
          this.error.set('Could not load orders.');
          this.loading.set(false);
        },
      });
  }
}
