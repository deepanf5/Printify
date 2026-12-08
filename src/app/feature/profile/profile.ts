import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface ProfileFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  postalCode: string;
  avatarUrl: string | null;
}

@Component({
  imports: [FormsModule],
  selector: 'app-profile',
  styleUrl: './profile.css',
  templateUrl: './profile.html',
})
export class Profile {
  saved = signal(false);

  form = signal<ProfileFormData>({
    firstName: 'Deepan',
    lastName: 'Palani',
    email: 'hello@Printify.com',
    phone: '(+91) 9443710029',
    location: 'Villupuram, Tamil Nadu, India',
    postalCode: '605757',
    avatarUrl: null,
  });

  displayName = computed(() => {
    const full = `${this.form().firstName} ${this.form().lastName}`.trim();
    return full || 'Your Name';
  });

  initials = computed(() => {
    const parts = this.displayName().split(/\s+/).filter(Boolean);
    return (
      parts
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'DP'
    );
  });

  updateField<K extends keyof ProfileFormData>(key: K, value: ProfileFormData[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
    this.saved.set(false);
  }

  onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      this.updateField('avatarUrl', typeof reader.result === 'string' ? reader.result : null);
    };
    reader.readAsDataURL(file);
  }

  saveChanges(): void {
    // Hook up your profile update service here if needed
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2500);
  }
}
