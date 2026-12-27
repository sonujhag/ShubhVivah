import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-rosebrand-950 via-[#6b0d2c] to-rosebrand-900 flex flex-col justify-center px-4 py-8">
      <div class="w-full max-w-md mx-auto">
        <div class="flex flex-col items-center text-center mb-6">
          <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-rosebrand-500 to-gold-500 shadow-xl flex items-center justify-center mb-3">
            <app-icon name="heart-filled" cls="w-8 h-8 text-white" />
          </div>
          <h1 class="text-3xl font-extrabold text-white tracking-tight">ShubhVivah</h1>
          <p class="text-sm text-rose-100/80 mt-1">Trusted matrimony for all Indian communities</p>
        </div>

        @if (!auth.isSupabaseConfigured()) {
          <div class="mb-4 rounded-2xl bg-amber-500/20 border border-amber-300/40 p-3.5 text-amber-100 text-xs">
            <p class="font-bold text-amber-200">Supabase credentials not configured yet</p>
            <p class="mt-0.5">
              Create a new Supabase project, run <code class="bg-black/30 px-1 rounded">supabase/schema.sql</code>,
              and paste your URL &amp; key into <code class="bg-black/30 px-1 rounded">src/environments/environment.ts</code>.
            </p>
          </div>
        }

        <div class="bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
          <h2 class="text-lg font-bold text-slate-900">Member Login</h2>
          <p class="text-xs text-slate-500 mt-0.5 mb-5">Continue your journey to find your life partner</p>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4" novalidate>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
              <input
                type="email"
                formControlName="email"
                placeholder="you@example.com"
                autocomplete="email"
                class="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-rosebrand-500"
              />
              @if (submitted() && form.controls.email.invalid) {
                <p class="text-xs text-rose-600 mt-1">Enter a valid email address.</p>
              }
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <input
                type="password"
                formControlName="password"
                placeholder="••••••••"
                autocomplete="current-password"
                class="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-rosebrand-500"
              />
              @if (submitted() && form.controls.password.invalid) {
                <p class="text-xs text-rose-600 mt-1">Password must be at least 6 characters.</p>
              }
            </div>

            <button
              type="submit"
              [disabled]="auth.authLoading() || !auth.isSupabaseConfigured()"
              class="w-full h-11 rounded-xl bg-gradient-to-r from-rosebrand-600 to-rosebrand-700 hover:from-rosebrand-700 hover:to-rosebrand-800 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              @if (auth.authLoading()) {
                <span class="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                Signing in...
              } @else {
                Sign In
              }
            </button>
          </form>

          <p class="text-center text-xs text-slate-500 mt-6">
            New to ShubhVivah?
            <a routerLink="/signup" class="font-bold text-rosebrand-600 hover:underline">Register Free</a>
          </p>
        </div>

        <p class="text-center text-[11px] text-rose-100/60 mt-5 flex items-center justify-center gap-1.5">
          <app-icon name="shield" cls="w-3.5 h-3.5" />
          Contact details stay private until mutual match
        </p>
      </div>
    </div>
  `,
})
export class LoginComponent {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  readonly submitted = signal(false);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  async onSubmit(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid || !this.auth.isSupabaseConfigured()) return;
    const { email, password } = this.form.getRawValue();
    await this.auth.signIn(email, password);
  }
}
