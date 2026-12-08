import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
// import { HlmLabelImports } from '@spartan-ng/helm/label';

export interface LoginModel {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormField, RouterLink, HlmInputImports, HlmButtonImports],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly router = inject(Router);

  readonly submitting = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginModel = signal<LoginModel>({
    email: '',
    password: '',
    rememberMe: false,
  });

  readonly loginForm = form(this.loginModel, (schemaPath) => {
    required(schemaPath.email, { message: 'Please enter your email address.' });
    email(schemaPath.email, { message: 'Please enter a valid email address.' });

    required(schemaPath.password, { message: 'Please enter your password.' });
    minLength(schemaPath.password, 8, {
      message: 'Password must be at least 8 characters.',
    });
  });

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  onGoogleLogin(): void {
    this.errorMessage.set(null);
    this.router.navigate(['/']);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);

    this.loginForm.email().markAsTouched();
    this.loginForm.password().markAsTouched();

    if (this.loginForm().invalid()) {
      return;
    }

    this.submitting.set(true);

    const raw = this.loginModel();
    const payload: LoginPayload = {
      email: raw.email.trim().toLowerCase(),
      password: raw.password,
      rememberMe: raw.rememberMe,
    };

    // Connect this to your AuthService.login(payload) endpoint
    void payload;
    this.submitting.set(false);
    this.router.navigate(['/']);
  }
}
