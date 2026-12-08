import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { email, form, FormField, minLength, required, validate } from '@angular/forms/signals';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
// import { HlmLabelImports } from '@spartan-ng/helm/label';

export interface RegisterModel {
  fullName: string;
  email: string;
  password: string;
  agreeTerms: boolean;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  agreedToTerms: boolean;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormField, RouterLink, HlmInputImports, HlmButtonImports],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly registerModel = signal<RegisterModel>({
    fullName: '',
    email: '',
    password: '',
    agreeTerms: false,
  });

  readonly registerForm = form(this.registerModel, (schemaPath) => {
    required(schemaPath.fullName, { message: 'Please enter your full name.' });
    minLength(schemaPath.fullName, 2, {
      message: 'Full name must be at least 2 characters.',
    });

    required(schemaPath.email, { message: 'Please enter your email address.' });
    email(schemaPath.email, { message: 'Please enter a valid email address.' });

    required(schemaPath.password, { message: 'Please create a password.' });
    minLength(schemaPath.password, 8, {
      message: 'Password must be at least 8 characters.',
    });

    validate(schemaPath.agreeTerms, ({ value }) =>
      value()
        ? null
        : { kind: 'termsRequired', message: 'Please accept the Terms & Privacy to continue.' },
    );
  });

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  onGoogleRegister(): void {
    this.errorMessage.set(null);
    this.router.navigate(['/']);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);

    this.registerForm.fullName().markAsTouched();
    this.registerForm.email().markAsTouched();
    this.registerForm.password().markAsTouched();
    this.registerForm.agreeTerms().markAsTouched();

    if (this.registerForm().invalid()) {
      return;
    }

    this.submitting.set(true);

    const raw = this.registerModel();
    const payload: RegisterPayload = {
      fullName: raw.fullName.trim(),
      email: raw.email.trim().toLowerCase(),
      password: raw.password,
      agreedToTerms: raw.agreeTerms,
    };

    // Connect this to your AuthService.register(payload) endpoint
    void payload;
    this.submitting.set(false);
    this.router.navigate(['/login']);
  }
}
