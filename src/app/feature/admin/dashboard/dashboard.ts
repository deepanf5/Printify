import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ProductI } from '../../../core/model/product.model';
import { DashboardOrderI } from './model/dashboard.model';
import { DashboardS } from './services/dashboard';

@Component({
  imports: [],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly dashboardService = inject(DashboardS);

  readonly products = signal<ProductI[]>([]);
  readonly orders = signal<DashboardOrderI[]>([]);
  readonly customerCount = signal(0);

  readonly loading = signal(false);
  readonly errorMessage = signal('');

  // Count only delivered orders as sales in this starter dashboard.
  readonly totalSales = computed(() =>
    this.orders()
      .filter((order) => order.status === 'delivered')
      .reduce((total, order) => total + order.total, 0),
  );

  readonly totalOrders = computed(() => this.orders().length);

  readonly lowStockProducts = computed(
    () => this.products().filter((product) => product.stock < 10).length,
  );

  readonly recentOrders = computed(() =>
    [...this.orders()]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5),
  );

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.dashboardService.getDashboardData().subscribe({
      next: ({ products, orders, customers }) => {
        this.products.set(products);
        this.orders.set(orders);
        this.customerCount.set(customers.length);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Unable to load dashboard data. Check JSON Server.');
        this.loading.set(false);
      },
      complete: () => {
        this.loading.set(false);
      },
    });
  }
}
