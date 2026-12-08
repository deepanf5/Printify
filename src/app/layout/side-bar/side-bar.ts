import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChartNoAxesCombined,
  lucideChevronRight,
  lucideChevronsUpDown,
  lucideGalleryVerticalEnd,
  lucideMegaphone,
  lucidePackage,
  lucidePalette,
  lucideSettings,
  lucideShoppingBag,
  lucideUser,
  lucideUsers,
  lucideWarehouse,
} from '@ng-icons/lucide';
import { HlmCollapsibleImports } from '@spartan-ng/helm/collapsible';
import { HlmSidebarImports } from '@spartan-ng/helm/sidebar';

export interface SidebarItem {
  title: string;
  route: string;
}

export interface SidebarGroup {
  title: string;
  icon: string;
  defaultOpen: boolean;
  items: SidebarItem[];
}

@Component({
  selector: 'app-side-bar',
  standalone: true,
  imports: [
    HlmSidebarImports,
    HlmCollapsibleImports,
    NgIcon,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  templateUrl: './side-bar.html',
  styleUrl: './side-bar.css',
  providers: [
    provideIcons({
      lucideChevronRight,
      lucideChevronsUpDown,
      lucideGalleryVerticalEnd,
      lucidePackage,
      lucideShoppingBag,
      lucidePalette,
      lucideUsers,
      lucideWarehouse,
      lucideMegaphone,
      lucideChartNoAxesCombined,
      lucideSettings,
      lucideUser,
    }),
  ],
})
export class SideBar {
  readonly _store = {
    name: 'Printify',
    plan: 'Enterprise',
    icon: 'lucideGalleryVerticalEnd',
  };

  readonly _user = {
    name: 'Printify',
    email: 'hello@Printify.com',
    initials: 'SP',
  };

  readonly _items: SidebarGroup[] = [
    {
      title: 'Shop',
      icon: 'lucidePackage',
      defaultOpen: true,
      items: [{ title: 'All T-Shirts', route: '/products' }],
    },
    {
      title: 'Customize',
      icon: 'lucidePalette',
      defaultOpen: true,
      items: [{ title: 'Customize Shirt', route: '/customize' }],
    },
    {
      title: 'Orders',
      icon: 'lucideShoppingBag',
      defaultOpen: true,
      items: [{ title: 'My Orders', route: '/orders' }],
    },
    {
      title: 'Profile',
      icon: 'lucideUser',
      defaultOpen: true,
      items: [{ title: 'My Profile', route: '/profile' }],
    },
  ];
}
