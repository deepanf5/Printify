import { CurrencyPipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { OrderI } from '../../core/model/customize.model';
import { ProductI } from '../../core/model/product.model';
import { OrderService } from '../../core/services/order/order';
import { Product } from '../../core/services/product';
import { lucideCircleCheck } from '@ng-icons/lucide';
import { toast } from 'ngx-sonner';

export type PaymentMethod = 'UPI' | 'Card' | 'COD';
export type ShirtSide = 'front' | 'back';

export interface SideDesignSnapshot {
  logoDataUrl: string | null;
  logoName: string;
  scale: number;
  x: number;
  y: number;
}

export interface CustomCheckoutSnapshot {
  productId: string;
  productName: string;
  color: string;
  size: string;
  shirtHex: string;
  frontImage: string;
  backImage: string;
  sides: Record<ShirtSide, SideDesignSnapshot>;
}

export interface AddressSuggestion {
  placeId: number;
  label: string;
  streetLine: string;
  city: string;
  pincode: string;
}

export interface OrderSuccessToast {
  title: string;
  description: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  address?: {
    house_number?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state_district?: string;
    county?: string;
    postcode?: string;
  };
}

interface PostalApiPostOffice {
  District?: string;
  Region?: string;
  State?: string;
}

interface PostalApiResponse {
  Status?: string;
  PostOffice?: PostalApiPostOffice[] | null;
}

const CUSTOM_CHECKOUT_STORAGE_KEY = 'printify_custom_checkout_v1';

const SHIRT_COLOR_HEX: Record<string, string> = {
  Black: '#18181b',
  'Washed Black': '#27272a',
  White: '#f8fafc',
  'Off White': '#f3efe6',
  Navy: '#1e293b',
  Grey: '#94a3b8',
  'Washed Grey': '#64748b',
  Charcoal: '#334155',
  Olive: '#4d5d3b',
  'Forest Green': '#1f4532',
  Beige: '#d6c7b2',
  Sand: '#d8cbb8',
  Stone: '#cbc6be',
  Burgundy: '#5c1d28',
  Brown: '#4a3525',
  'Sky Blue': '#7dd3fc',
  Yellow: '#eab308',
  Teal: '#0f766e',
};

const LIGHT_SHIRT_COLORS = new Set([
  'White',
  'Off White',
  'Beige',
  'Sand',
  'Stone',
  'Sky Blue',
  'Yellow',
]);

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, HlmButtonImports, NgIcon],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
  providers: [provideIcons({ lucideCircleCheck })],
})
export class Checkout implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly productService = inject(Product);
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly addressInput$ = new Subject<string>();

  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly Math = Math;
  readonly paymentMethods: readonly PaymentMethod[] = ['UPI', 'Card', 'COD'];

  readonly products = signal<ProductI[]>([]);
  readonly selectedProductId = signal<string>('');
  readonly color = signal<string>('Black');
  readonly size = signal<string>('L');
  readonly mode = signal<'plain' | 'custom'>('plain');
  readonly quantity = signal<number>(1);
  readonly brokenImage = signal<boolean>(false);

  readonly customDesign = signal<CustomCheckoutSnapshot | null>(null);
  readonly previewSide = signal<ShirtSide>('front');

  readonly fullName = signal<string>('');
  readonly phone = signal<string>('');
  readonly addressLine = signal<string>('');
  readonly city = signal<string>('');
  readonly pincode = signal<string>('');
  readonly paymentMethod = signal<PaymentMethod>('UPI');

  readonly addressSuggestions = signal<AddressSuggestion[]>([]);
  readonly addressLoading = signal<boolean>(false);
  readonly showSuggestions = signal<boolean>(false);

  readonly pincodeLoading = signal<boolean>(false);
  readonly pincodeHint = signal<string | null>(null);

  readonly loading = signal<boolean>(true);
  readonly submitting = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly orderToast = signal<OrderSuccessToast | null>(null);

  readonly customPrintFee = 149;
  readonly freeShippingThreshold = 999;
  readonly shippingCharge = 79;

  readonly activeProduct = computed<ProductI | null>(() => {
    const list = this.products();
    return list.find((p) => p.id === this.selectedProductId()) ?? list[0] ?? null;
  });

  readonly shirtHex = computed<string>(
    () => this.customDesign()?.shirtHex ?? SHIRT_COLOR_HEX[this.color()] ?? '#18181b',
  );

  readonly trimStroke = computed<string>(() =>
    LIGHT_SHIRT_COLORS.has(this.color()) ? 'rgba(15, 23, 42, 0.24)' : 'rgba(255, 255, 255, 0.26)',
  );

  readonly activeSideDesign = computed<SideDesignSnapshot | null>(() => {
    const snap = this.customDesign();
    if (!snap) return null;
    return snap.sides[this.previewSide()];
  });

  readonly activePreviewImage = computed<string>(() => {
    const prod = this.activeProduct();
    const snap = this.customDesign();
    const frontImg = snap?.frontImage || prod?.images?.front || prod?.image || '';
    const backImg = snap?.backImage || prod?.images?.back || '';

    if (this.previewSide() === 'back') {
      return backImg && backImg !== frontImg ? backImg : '';
    }
    return frontImg;
  });

  readonly unitPrice = computed<number>(() => {
    const base = this.activeProduct()?.price ?? 499;
    return base + (this.mode() === 'custom' ? this.customPrintFee : 0);
  });

  readonly subtotal = computed<number>(() => this.unitPrice() * this.quantity());

  readonly deliveryFee = computed<number>(() =>
    this.subtotal() >= this.freeShippingThreshold ? 0 : this.shippingCharge,
  );

  readonly grandTotal = computed<number>(() => this.subtotal() + this.deliveryFee());

  readonly isFormValid = computed<boolean>(() => {
    const prod = this.activeProduct();
    if (!prod) return false;

    const hasName = this.fullName().trim().length >= 2;
    const hasPhone = /^\d{10}$/.test(this.phone().trim());
    const hasAddress = this.addressLine().trim().length >= 5;
    const hasCity = this.city().trim().length >= 2;
    const hasPincode = /^\d{6}$/.test(this.pincode().trim());

    return hasName && hasPhone && hasAddress && hasCity && hasPincode;
  });

  constructor() {
    this.setupAddressAutocomplete();
    this.destroyRef.onDestroy(() => {
      if (this.toastTimer) {
        clearTimeout(this.toastTimer);
      }
    });
  }

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const qpId = qp.get('productId');
    const qpColor = qp.get('color');
    const qpSize = qp.get('size');
    const qpMode = qp.get('mode') === 'custom' ? 'custom' : 'plain';

    this.mode.set(qpMode);

    const savedDesign = this.readSnapshotFromStorage();
    if (savedDesign && qpMode === 'custom') {
      this.customDesign.set(savedDesign);
      if (savedDesign.color) this.color.set(savedDesign.color);
      if (savedDesign.size) this.size.set(savedDesign.size);
    }

    this.productService
      .getProduct()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.products.set(list);
          const targetId = qpId ?? savedDesign?.productId ?? null;
          const prod = list.find((p) => p.id === targetId) ?? list[0];
          if (prod) {
            this.selectedProductId.set(prod.id);
            const preferredColor = qpColor ?? savedDesign?.color ?? null;
            const preferredSize = qpSize ?? savedDesign?.size ?? null;

            this.color.set(
              preferredColor && prod.colors.includes(preferredColor)
                ? preferredColor
                : (prod.colors[0] ?? 'Black'),
            );
            this.size.set(
              preferredSize && prod.sizes.includes(preferredSize)
                ? preferredSize
                : (prod.sizes[0] ?? 'L'),
            );
          }
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Could not load product details.');
          this.loading.set(false);
        },
      });
  }

  private readSnapshotFromStorage(): CustomCheckoutSnapshot | null {
    try {
      const raw = sessionStorage.getItem(CUSTOM_CHECKOUT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CustomCheckoutSnapshot;
      return parsed?.sides?.front && parsed?.sides?.back ? parsed : null;
    } catch {
      return null;
    }
  }

  private setupAddressAutocomplete(): void {
    this.addressInput$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        switchMap((query) => {
          const trimmed = query.trim();
          if (trimmed.length < 3) {
            this.addressLoading.set(false);
            this.addressSuggestions.set([]);
            return of([]);
          }

          this.addressLoading.set(true);
          const params = new HttpParams()
            .set('q', trimmed)
            .set('format', 'jsonv2')
            .set('addressdetails', '1')
            .set('countrycodes', 'in')
            .set('limit', '6');

          return this.http
            .get<NominatimResult[]>('https://nominatim.openstreetmap.org/search', { params })
            .pipe(
              catchError(() => {
                this.addressLoading.set(false);
                return of([]);
              }),
            );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((results) => {
        this.addressLoading.set(false);
        const mapped: AddressSuggestion[] = results.map((item) => {
          const addr = item.address ?? {};
          const streetParts = [
            addr.house_number,
            addr.road,
            addr.neighbourhood ?? addr.suburb,
          ].filter(Boolean);
          const fallbackStreet = item.display_name.split(',').slice(0, 2).join(', ').trim();
          const detectedCity =
            addr.city || addr.town || addr.village || addr.state_district || addr.county || '';
          const rawPin = (addr.postcode ?? '').replace(/\D/g, '').slice(0, 6);

          return {
            placeId: item.place_id,
            label: item.display_name,
            streetLine: streetParts.length > 0 ? streetParts.join(', ') : fallbackStreet,
            city: detectedCity,
            pincode: rawPin,
          };
        });

        this.addressSuggestions.set(mapped);
        this.showSuggestions.set(mapped.length > 0);
      });
  }

  onAddressInput(value: string): void {
    this.addressLine.set(value);
    if (value.trim().length < 3) {
      this.addressSuggestions.set([]);
      this.showSuggestions.set(false);
      this.addressLoading.set(false);
      return;
    }
    this.showSuggestions.set(true);
    this.addressInput$.next(value);
  }

  selectAddressSuggestion(suggestion: AddressSuggestion): void {
    this.addressLine.set(suggestion.streetLine || suggestion.label);
    if (suggestion.city) {
      this.city.set(suggestion.city);
    }
    if (suggestion.pincode.length === 6) {
      this.pincode.set(suggestion.pincode);
      this.pincodeHint.set(suggestion.city || null);
    }
    this.addressSuggestions.set([]);
    this.showSuggestions.set(false);
  }

  onAddressBlur(): void {
    setTimeout(() => this.showSuggestions.set(false), 150);
  }

  onPincodeChange(rawValue: string): void {
    const cleaned = rawValue.replace(/\D/g, '').slice(0, 6);
    this.pincode.set(cleaned);
    this.pincodeHint.set(null);

    if (cleaned.length !== 6) {
      this.pincodeLoading.set(false);
      return;
    }

    this.pincodeLoading.set(true);
    this.http
      .get<PostalApiResponse[]>(`https://api.postalpincode.in/pincode/${cleaned}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.pincodeLoading.set(false);
          const entry = res?.[0];
          const firstOffice = entry?.PostOffice?.[0];
          const detectedCity = firstOffice?.District || firstOffice?.Region || '';

          if (entry?.Status === 'Success' && detectedCity) {
            this.city.set(detectedCity);
            this.pincodeHint.set(
              firstOffice?.State ? `${detectedCity}, ${firstOffice.State}` : detectedCity,
            );
          } else {
            this.pincodeHint.set('PIN not found — enter city manually.');
          }
        },
        error: () => {
          this.pincodeLoading.set(false);
          this.pincodeHint.set('Could not detect city — enter manually.');
        },
      });
  }

  setPreviewSide(side: ShirtSide): void {
    this.previewSide.set(side);
    this.brokenImage.set(false);
  }

  updateQuantity(delta: number): void {
    this.quantity.update((q) => Math.max(1, Math.min(20, q + delta)));
  }

  showOrderSuccessToast(title: string, description: string, durationMs = 4000): void {
    this.orderToast.set({ title, description });
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.orderToast.set(null);
    }, durationMs);
  }

  dismissOrderToast(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.orderToast.set(null);
  }

  private buildJsonOrderPayload(prod: ProductI, snap: CustomCheckoutSnapshot | null): OrderI {
    const cleanName = this.fullName().trim();
    const cleanPhone = this.phone().trim();
    const cleanAddress = this.addressLine().trim();
    const cleanCity = this.city().trim();
    const cleanPincode = this.pincode().trim();
    const shippingAddress = `${cleanAddress}, ${cleanCity} - ${cleanPincode}`;

    return {
      productId: prod.id,
      productName: prod.name,
      color: this.color(),
      size: this.size(),
      quantity: this.quantity(),
      unitPrice: this.unitPrice(),
      totalPrice: this.grandTotal(),
      mode: this.mode(),
      paymentMethod: this.paymentMethod(),
      phone: cleanPhone,
      ...(this.mode() === 'custom' && snap
        ? {
            design: {
              front: {
                logoDataUrl: null,
                logoName: snap.sides.front.logoName,
                scale: snap.sides.front.scale,
                x: snap.sides.front.x,
                y: snap.sides.front.y,
              },
              back: {
                logoDataUrl: null,
                logoName: snap.sides.back.logoName,
                scale: snap.sides.back.scale,
                x: snap.sides.back.x,
                y: snap.sides.back.y,
              },
            },
          }
        : {}),
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
      customerName: cleanName,
      shippingAddress,
    };
  }

  submitCheckout(): void {
    const prod = this.activeProduct();
    if (!prod || !this.isFormValid() || this.submitting()) return;

    this.error.set(null);
    this.submitting.set(true);

    const snap = this.mode() === 'custom' ? this.customDesign() : null;
    const payload = this.buildJsonOrderPayload(prod, snap);

    this.orderService
      .createOrder(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          try {
            sessionStorage.removeItem(CUSTOM_CHECKOUT_STORAGE_KEY);
          } catch {
            // Ignore storage cleanup errors
          }
          this.submitting.set(false);
          this.showOrderSuccessToast(
            'Order placed successfully!',
            `${prod.name} (${this.color()}, ${this.size()}) has been confirmed.`,
          );
          this.router.navigate(['/products']);
        },
        error: () => {
          this.error.set('Could not place order. Check that json-server is running on port 3000.');
          this.submitting.set(false);
        },
      });
  }
}
