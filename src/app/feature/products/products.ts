import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { ProductI } from '../../core/model/product.model';
import { Product } from '../../core/services/product';

export interface ShirtSelection {
  color?: string;
  size?: string;
}

export type ShirtAngle = 'front' | 'back' | 'side';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './products.html',
  styleUrl: './products.css',
})
export class Products implements OnInit {
  private readonly productService = inject(Product);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly productList = signal<ProductI[]>([]);
  readonly selections = signal<Record<string, ShirtSelection>>({});
  readonly activeAngles = signal<Record<string, ShirtAngle>>({});
  readonly brokenImages = signal<Record<string, boolean>>({});
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.productService
      .getProduct()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.productList.set(res);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Could not load shirts from json-server.');
          this.loading.set(false);
        },
      });
  }

  selectColor(productId: string, color: string): void {
    this.selections.update((curr) => ({
      ...curr,
      [productId]: { ...curr[productId], color },
    }));
  }

  selectSize(productId: string, size: string): void {
    this.selections.update((curr) => ({
      ...curr,
      [productId]: { ...curr[productId], size },
    }));
  }

  getSelection(productId: string): ShirtSelection {
    return this.selections()[productId] ?? {};
  }

  hasColorAndSize(product: ProductI): boolean {
    const sel = this.getSelection(product.id);
    return Boolean(sel.color && sel.size);
  }

  getAvailableAngles(product: ProductI): ShirtAngle[] {
    const angles: ShirtAngle[] = ['front'];
    if (product.images?.back) angles.push('back');
    if (product.images?.side) angles.push('side');
    return angles;
  }

  getActiveAngle(product: ProductI): ShirtAngle {
    const current = this.activeAngles()[product.id] ?? 'front';
    const available = this.getAvailableAngles(product);
    return available.includes(current) ? current : 'front';
  }

  setAngle(productId: string, angle: ShirtAngle): void {
    this.activeAngles.update((curr) => ({
      ...curr,
      [productId]: angle,
    }));
  }

  getActiveImage(product: ProductI): string {
    const angle = this.getActiveAngle(product);
    if (angle === 'back' && product.images?.back) return product.images.back;
    if (angle === 'side' && product.images?.side) return product.images.side;
    return product.images?.front ?? product.image;
  }

  markImageBroken(productId: string): void {
    this.brokenImages.update((curr) => ({ ...curr, [productId]: true }));
  }

  onCustomize(product: ProductI): void {
    const sel = this.getSelection(product.id);
    if (!sel.color || !sel.size) return;

    this.router.navigate(['/customize'], {
      queryParams: {
        productId: product.id,
        color: sel.color,
        size: sel.size,
      },
    });
  }

  onOrderNow(item: ProductI): void {
    const sel = this.getSelection(item.id);
    if (!sel.color || !sel.size) return;

    this.router.navigate(['/orders'], {
      queryParams: {
        productId: item.id,
        color: sel.color,
        size: sel.size,
        mode: 'plain',
      },
    });
  }
}
