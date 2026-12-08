import { Component, computed, input, signal } from '@angular/core';

export type ShirtSide = 'front' | 'back';

export interface SideDesignValue {
  logoDataUrl: string | null;
  logoName: string;
  scale: number;
  x: number;
  y: number;
}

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
  imports: [],
  selector: 'app-preview',
  styleUrl: './preview.css',
  templateUrl: './preview.html',
})
export class Preview {
  readonly productId = input<string>('');
  readonly productName = input<string>('T-Shirt');
  readonly color = input<string>('Black');
  readonly shirtHex = input<string>('#18181b');
  readonly frontImage = input<string>('');
  readonly backImage = input<string>('');
  readonly frontDesign = input<SideDesignValue>({
    logoDataUrl: null,
    logoName: '',
    scale: 80,
    x: 0,
    y: 0,
  });
  readonly backDesign = input<SideDesignValue>({
    logoDataUrl: null,
    logoName: '',
    scale: 80,
    x: 0,
    y: 0,
  });
  readonly initialSide = input<ShirtSide>('front');

  readonly viewSide = signal<ShirtSide>('front');

  constructor() {
    // Sync initial side when opened
  }

  readonly activeSide = computed<SideDesignValue>(() =>
    this.viewSide() === 'back' ? this.backDesign() : this.frontDesign(),
  );

  readonly activeShirtImage = computed(() => {
    if (this.viewSide() === 'back') {
      return this.backImage() && this.backImage() !== this.frontImage() ? this.backImage() : '';
    }
    return this.frontImage();
  });

  readonly trimStroke = computed(() =>
    LIGHT_SHIRT_COLORS.has(this.color()) ? 'rgba(15, 23, 42, 0.24)' : 'rgba(255, 255, 255, 0.26)',
  );

  setViewSide(side: ShirtSide): void {
    this.viewSide.set(side);
  }
}
