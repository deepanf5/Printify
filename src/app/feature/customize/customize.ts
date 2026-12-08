import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { ProductI } from '../../core/model/product.model';
import { Product } from '../../core/services/product';
import { Preview, SideDesignValue } from '../preview/preview';

export interface UploadedLogoItem {
  id: string;
  name: string;
  dataUrl: string;
}

export interface SideCustomization {
  logoId: string | null;
  scale: number;
  x: number;
  y: number;
}

export type ShirtSide = 'front' | 'back';
export type PositionPreset = 'center' | 'top-center' | 'lower-center' | 'left' | 'right';

export interface CustomCheckoutSnapshot {
  productId: string;
  productName: string;
  color: string;
  size: string;
  shirtHex: string;
  frontImage: string;
  backImage: string;
  sides: Record<ShirtSide, SideDesignValue>;
}

export const CUSTOM_CHECKOUT_STORAGE_KEY = 'printify_custom_checkout_v1';

const MAX_UPLOAD_IMAGES = 4;

const DEFAULT_SIDE_STATE: SideCustomization = {
  logoId: null,
  scale: 80,
  x: 0,
  y: 0,
};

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
  selector: 'app-customize',
  standalone: true,
  imports: [HlmButtonImports, Preview, HlmAlertDialogImports],
  templateUrl: './customize.html',
  styleUrl: './customize.css',
})
export class Customize implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(Product);
  private readonly destroyRef = inject(DestroyRef);

  private activeReaders = new Set<FileReader>();
  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private initialSideX = 0;
  private initialSideY = 0;

  readonly maxImages = MAX_UPLOAD_IMAGES;
  readonly products = signal<ProductI[]>([]);
  readonly selectedProductId = signal<string>('');
  readonly shirtColor = signal<string>('Black');
  readonly selectedSize = signal<string>('L');
  readonly angle = signal<ShirtSide>('front');
  readonly brokenImage = signal<boolean>(false);
  readonly previewOpen = signal<boolean>(false);
  readonly refreshConfirmOpen = signal<boolean>(false);

  readonly uploadedLogos = signal<UploadedLogoItem[]>([]);
  readonly uploadError = signal<string | null>(null);

  readonly sideStates = signal<Record<ShirtSide, SideCustomization>>({
    front: { ...DEFAULT_SIDE_STATE },
    back: { ...DEFAULT_SIDE_STATE },
  });

  readonly currentSideConfig = computed(() => this.sideStates()[this.angle()]);

  readonly activeLogo = computed(() => {
    const logos = this.uploadedLogos();
    const selectedId = this.currentSideConfig().logoId;
    if (!selectedId) return null;
    return logos.find((item) => item.id === selectedId) ?? null;
  });

  readonly imageScale = computed(() => this.currentSideConfig().scale);
  readonly posX = computed(() => this.currentSideConfig().x);
  readonly posY = computed(() => this.currentSideConfig().y);

  readonly remainingSlots = computed(() =>
    Math.max(0, MAX_UPLOAD_IMAGES - this.uploadedLogos().length),
  );

  readonly activeProduct = computed(() => {
    const list = this.products();
    return list.find((p) => p.id === this.selectedProductId()) ?? list[0] ?? null;
  });

  readonly activeShirtImage = computed(() => {
    const prod = this.activeProduct();
    const frontImg = prod?.images?.front ?? prod?.image ?? '';
    const backImg = prod?.images?.back ?? '';

    if (this.angle() === 'back') {
      return backImg && backImg !== frontImg ? backImg : '';
    }
    return frontImg;
  });

  readonly shirtFill = computed(() => SHIRT_COLOR_HEX[this.shirtColor()] ?? '#18181b');

  readonly trimStroke = computed(() =>
    LIGHT_SHIRT_COLORS.has(this.shirtColor())
      ? 'rgba(15, 23, 42, 0.24)'
      : 'rgba(255, 255, 255, 0.26)',
  );

  readonly frontDesignValue = computed<SideDesignValue>(() => this.buildSideDesignValue('front'));

  readonly backDesignValue = computed<SideDesignValue>(() => this.buildSideDesignValue('back'));

  readonly hasUnsavedDesign = computed(
    () =>
      this.uploadedLogos().length > 0 ||
      this.sideStates().front.logoId !== null ||
      this.sideStates().back.logoId !== null ||
      this.sideStates().front.x !== 0 ||
      this.sideStates().front.y !== 0 ||
      this.sideStates().back.x !== 0 ||
      this.sideStates().back.y !== 0,
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const reader of this.activeReaders) {
        if (reader.readyState === FileReader.LOADING) {
          reader.abort();
        }
      }
      this.activeReaders.clear();
      this.stopDragging();
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.refreshConfirmOpen()) {
      this.cancelRefresh();
      return;
    }
    if (this.previewOpen()) {
      this.closePreview();
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedDesign()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  ngOnInit(): void {
    const qpId = this.route.snapshot.queryParamMap.get('productId');
    const qpColor = this.route.snapshot.queryParamMap.get('color');
    const qpSize = this.route.snapshot.queryParamMap.get('size');

    this.productService
      .getProduct()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.products.set(list);
          const prod = list.find((p) => p.id === qpId) ?? list[0];
          if (prod) {
            this.selectedProductId.set(prod.id);
            const initialColor =
              qpColor && prod.colors.includes(qpColor) ? qpColor : (prod.colors[0] ?? 'Black');
            const initialSize =
              qpSize && prod.sizes.includes(qpSize) ? qpSize : (prod.sizes[0] ?? 'L');
            this.shirtColor.set(initialColor);
            this.selectedSize.set(initialSize);
          }
        },
      });
  }

  private buildSideDesignValue(side: ShirtSide): SideDesignValue {
    const cfg = this.sideStates()[side];
    const logo = this.uploadedLogos().find((l) => l.id === cfg.logoId) ?? null;
    return {
      logoDataUrl: logo?.dataUrl ?? null,
      logoName: logo?.name ?? '',
      scale: cfg.scale,
      x: cfg.x,
      y: cfg.y,
    };
  }

  setAngle(nextAngle: ShirtSide): void {
    this.stopDragging();
    this.brokenImage.set(false);
    this.angle.set(nextAngle);

    if (nextAngle === 'back') {
      this.sideStates.update((sides) => ({
        ...sides,
        back: {
          ...sides.back,
          y: sides.back.y === 0 ? -32 : sides.back.y,
        },
      }));
    }
  }

  private updateCurrentSide(patch: Partial<SideCustomization>): void {
    const currentAngle = this.angle();
    this.sideStates.update((curr) => ({
      ...curr,
      [currentAngle]: {
        ...curr[currentAngle],
        ...patch,
      },
    }));
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    this.uploadError.set(null);

    if (files.length === 0) return;

    const slotsLeft = this.remainingSlots();
    if (slotsLeft === 0) {
      this.uploadError.set(
        `Maximum of ${MAX_UPLOAD_IMAGES} images allowed. Remove one to upload another.`,
      );
      input.value = '';
      return;
    }

    let allowedFiles = files;
    if (files.length > slotsLeft) {
      allowedFiles = files.slice(0, slotsLeft);
      this.uploadError.set(
        `Only ${slotsLeft} more image(s) allowed (max ${MAX_UPLOAD_IMAGES}). Extra files were skipped.`,
      );
    }

    for (const file of allowedFiles) {
      if (!file.type.startsWith('image/')) {
        this.uploadError.set('Please choose valid image files (PNG, JPG, WebP, or SVG).');
        continue;
      }

      if (file.size > 5 * 1024 * 1024) {
        this.uploadError.set(`"${file.name}" exceeds 5 MB and was skipped.`);
        continue;
      }

      const reader = new FileReader();
      this.activeReaders.add(reader);

      reader.onload = () => {
        this.activeReaders.delete(reader);
        const dataUrl = reader.result as string;
        const item: UploadedLogoItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          dataUrl,
        };

        this.uploadedLogos.update((curr) => {
          if (curr.length >= MAX_UPLOAD_IMAGES) return curr;
          return [...curr, item];
        });
        this.updateCurrentSide({ logoId: item.id });
      };

      reader.onerror = () => {
        this.activeReaders.delete(reader);
        this.uploadError.set(`Could not read "${file.name}".`);
      };

      reader.readAsDataURL(file);
    }

    input.value = '';
  }

  selectLogo(logoId: string): void {
    this.updateCurrentSide({ logoId });
  }

  removeLogo(logoId: string, fileInput?: HTMLInputElement): void {
    this.uploadError.set(null);
    this.uploadedLogos.update((curr) => {
      const next = curr.filter((item) => item.id !== logoId);
      const fallbackId = next[0]?.id ?? null;

      this.sideStates.update((sides) => ({
        front: {
          ...sides.front,
          logoId: sides.front.logoId === logoId ? fallbackId : sides.front.logoId,
        },
        back: {
          ...sides.back,
          logoId: sides.back.logoId === logoId ? fallbackId : sides.back.logoId,
        },
      }));

      if (next.length === 0 && fileInput) {
        fileInput.value = '';
      }
      return next;
    });
  }

  clearAllUploads(fileInput?: HTMLInputElement): void {
    for (const reader of this.activeReaders) {
      if (reader.readyState === FileReader.LOADING) {
        reader.abort();
      }
    }
    this.activeReaders.clear();
    this.stopDragging();
    this.uploadedLogos.set([]);
    this.uploadError.set(null);
    this.sideStates.set({
      front: { ...DEFAULT_SIDE_STATE },
      back: { ...DEFAULT_SIDE_STATE },
    });
    if (fileInput) {
      fileInput.value = '';
    }
  }

  onScaleChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(value)) {
      this.updateCurrentSide({ scale: value });
    }
  }

  onPosXChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(value)) {
      this.updateCurrentSide({ x: value });
    }
  }

  onPosYChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(value)) {
      this.updateCurrentSide({ y: value });
    }
  }

  applyPreset(preset: PositionPreset): void {
    switch (preset) {
      case 'top-center':
        this.updateCurrentSide({ x: 0, y: -36, scale: 65 });
        break;
      case 'lower-center':
        this.updateCurrentSide({ x: 0, y: 46, scale: 65 });
        break;
      case 'left':
        this.updateCurrentSide({ x: 34, y: -26, scale: 42 });
        break;
      case 'right':
        this.updateCurrentSide({ x: -34, y: -26, scale: 42 });
        break;
      default:
        this.updateCurrentSide({ x: 0, y: 0, scale: 80 });
        break;
    }
  }

  resetPosition(): void {
    this.updateCurrentSide({ x: 0, y: 0 });
  }

  onArtworkPointerDown(event: PointerEvent): void {
    if (!this.activeLogo()) return;
    event.preventDefault();
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.initialSideX = this.posX();
    this.initialSideY = this.posY();

    window.addEventListener('pointermove', this.handleWindowPointerMove);
    window.addEventListener('pointerup', this.handleWindowPointerUp);
  }

  private readonly handleWindowPointerMove = (event: PointerEvent): void => {
    if (!this.isDragging) return;
    const dx = Math.round(event.clientX - this.dragStartX);
    const dy = Math.round(event.clientY - this.dragStartY);
    const nextX = Math.max(-75, Math.min(75, this.initialSideX + dx));
    const nextY = Math.max(-75, Math.min(80, this.initialSideY + dy));
    this.updateCurrentSide({ x: nextX, y: nextY });
  };

  private readonly handleWindowPointerUp = (): void => {
    this.stopDragging();
  };

  private stopDragging(): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    window.removeEventListener('pointermove', this.handleWindowPointerMove);
    window.removeEventListener('pointerup', this.handleWindowPointerUp);
  }

  removeActiveLogo(): void {
    this.stopDragging();
    this.updateCurrentSide({ logoId: null, x: 0, y: 0, scale: 80 });
  }

  openPreview(): void {
    this.stopDragging();
    this.previewOpen.set(true);
  }

  closePreview(): void {
    this.previewOpen.set(false);
  }

  proceedToOrder(): void {
    const prod = this.activeProduct();
    this.previewOpen.set(false);

    const snapshot: CustomCheckoutSnapshot = {
      productId: prod?.id ?? '',
      productName: prod?.name ?? 'T-Shirt',
      color: this.shirtColor(),
      size: this.selectedSize(),
      shirtHex: this.shirtFill(),
      frontImage: prod?.images?.front ?? prod?.image ?? '',
      backImage: prod?.images?.back ?? '',
      sides: {
        front: this.frontDesignValue(),
        back: this.backDesignValue(),
      },
    };

    try {
      sessionStorage.setItem(CUSTOM_CHECKOUT_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors if uploaded data URLs are very large
    }

    this.router.navigate(['/check-out'], {
      queryParams: {
        ...(prod ? { productId: prod.id } : {}),
        color: this.shirtColor(),
        size: this.selectedSize(),
        mode: 'custom',
      },
    });
  }

  openRefreshConfirm(): void {
    if (!this.hasUnsavedDesign()) {
      this.confirmRefresh();
      return;
    }
    this.refreshConfirmOpen.set(true);
  }

  cancelRefresh(): void {
    this.refreshConfirmOpen.set(false);
  }

  confirmRefresh(): void {
    this.refreshConfirmOpen.set(false);
    this.clearAllUploads();
    window.location.reload();
  }
}
