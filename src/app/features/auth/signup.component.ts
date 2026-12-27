import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CREATED_FOR_OPTIONS } from '../../core/constants/matrimony.constants';
import { CreatedFor, Gender } from '../../core/models/matrimony.models';
import { AuthService } from '../../core/services/auth.service';
import { sanitizePhone10 } from '../../core/utils/date.utils';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-rosebrand-950 via-[#6b0d2c] to-rosebrand-900 flex flex-col justify-center px-4 py-8">
      <div class="w-full max-w-md mx-auto">
        <div class="flex flex-col items-center text-center mb-5">
          <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-rosebrand-500 to-gold-500 shadow-lg flex items-center justify-center mb-2.5">
            <app-icon name="heart-filled" cls="w-7 h-7 text-white" />
          </div>
          <h1 class="text-2xl font-extrabold text-white tracking-tight">Create Free Profile</h1>
          <p class="text-xs text-rose-100/80 mt-1">Open to all religions &amp; communities across India</p>
        </div>

        <div class="bg-white rounded-3xl shadow-2xl p-6 sm:p-7">
          @if (emailSent()) {
            <div class="text-center py-4">
              <app-icon name="check-circle" cls="w-12 h-12 text-emerald-600 mx-auto mb-2" />
              <h2 class="text-lg font-bold text-slate-900">Verify your email</h2>
              <p class="text-xs text-slate-600 mt-2">
                We sent a confirmation link to <strong>{{ form.controls.email.value }}</strong>.
                Confirm it and sign in to complete your profile.
              </p>
              <a routerLink="/login" class="mt-5 inline-flex items-center justify-center w-full h-11 rounded-xl bg-rosebrand-600 text-white text-sm font-semibold">
                Go to Login
              </a>
            </div>
          } @else {
            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-3.5" novalidate>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Profile Created For *</label>
                  <select formControlName="createdFor" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
                    @for (opt of createdForOptions; track opt) {
                      <option [value]="opt">{{ opt }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                  <select formControlName="gender" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  formControlName="fullName"
                  placeholder="Enter full name"
                  class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm focus:ring-2 focus:ring-rosebrand-500 focus:outline-none"
                />
                @if (submitted() && form.controls.fullName.invalid) {
                  <p class="text-[11px] text-rose-600 mt-0.5">Name is required (min 2 chars).</p>
                }
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    formControlName="dob"
                    [max]="maxDobISO"
                    class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm"
                  />
                  @if (submitted() && form.controls.dob.invalid) {
                    <p class="text-[11px] text-rose-600 mt-0.5">Must be 18+ years old.</p>
                  }
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Mobile (Private) *</label>
                  <input
                    type="tel"
                    inputmode="numeric"
                    maxlength="10"
                    formControlName="phone"
                    (input)="onPhoneInput($event)"
                    placeholder="9876543210"
                    class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  @if (submitted() && form.controls.phone.invalid) {
                    <p class="text-[11px] text-rose-600 mt-0.5">10-digit number required.</p>
                  }
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  formControlName="email"
                  placeholder="you@example.com"
                  class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm focus:ring-2 focus:ring-rosebrand-500 focus:outline-none"
                />
                @if (submitted() && form.controls.email.invalid) {
                  <p class="text-[11px] text-rose-600 mt-0.5">Enter a valid email.</p>
                }
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                <input
                  type="password"
                  formControlName="password"
                  placeholder="Min 6 characters"
                  class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm focus:ring-2 focus:ring-rosebrand-500 focus:outline-none"
                />
                @if (submitted() && form.controls.password.invalid) {
                  <p class="text-[11px] text-rose-600 mt-0.5">Min 6 characters required.</p>
                }
              </div>

              <button
                type="submit"
                [disabled]="auth.authLoading() || !auth.isSupabaseConfigured()"
                class="w-full h-11 rounded-xl bg-gradient-to-r from-rosebrand-600 to-rosebrand-700 text-white text-sm font-semibold shadow-sm mt-1 disabled:opacity-60"
              >
                {{ auth.authLoading() ? 'Creating profile...' : 'Create Free Account' }}
              </button>
            </form>

            <p class="text-center text-xs text-slate-500 mt-5">
              Already registered?
              <a routerLink="/login" class="font-bold text-rosebrand-600 hover:underline">Sign In</a>
            </p>
          }
        </div>
      </div>
    </div>
  `,
})
export class SignupComponent {
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly createdForOptions = CREATED_FOR_OPTIONS;
  readonly submitted = signal(false);
  readonly emailSent = signal(false);

  // Enforce 18+ minimum age
  readonly maxDobISO = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  readonly form = this.fb.nonNullable.group({
    createdFor: ['Self' as CreatedFor, [Validators.required]],
    gender: ['Male' as Gender, [Validators.required]],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    dob: ['1997-05-15', [Validators.required]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = sanitizePhone10(input.value);
    input.value = cleaned;
    this.form.controls.phone.setValue(cleaned, { emitEvent: false });
  }

  async onSubmit(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid || !this.auth.isSupabaseConfigured()) return;
    if (this.form.controls.dob.value > this.maxDobISO) {
      this.form.controls.dob.setErrors({ underage: true });
      return;
    }
    const res = await this.auth.signUp(this.form.getRawValue());
    if (res.needsEmailVerification) this.emailSent.set(true);
  }
}
