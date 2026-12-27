import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '@supabase/supabase-js';
import { CreatedFor, Gender, PartnerPreferences, Profile, ProfileContact } from '../models/matrimony.models';
import { parseAppError } from '../utils/error.utils';
import { SupabaseService } from './supabase.service';
import { ToastService } from './toast.service';

export interface SignUpInput {
  fullName: string;
  gender: Gender;
  createdFor: CreatedFor;
  dob: string;
  phone: string;
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly session = signal<Session | null>(null);
  readonly myProfile = signal<Profile | null>(null);
  readonly myContact = signal<ProfileContact | null>(null);
  readonly myPreferences = signal<PartnerPreferences | null>(null);
  readonly isAdmin = signal<boolean>(false);
  readonly isInitialized = signal<boolean>(false);
  readonly authLoading = signal<boolean>(false);

  readonly user = computed(() => this.session()?.user ?? null);
  readonly userId = computed(() => this.session()?.user?.id ?? null);
  readonly isAuthenticated = computed(() => !!this.session()?.user);
  readonly isSupabaseConfigured = computed(() => this.supabase.isConfigured);

  private initPromise: Promise<void> | null = null;

  constructor() {
    this.ensureInitialized();
  }

  ensureInitialized(): Promise<void> {
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const client = this.supabase.maybeClient;
      if (!client) {
        this.isInitialized.set(true);
        return;
      }

      try {
        const { data } = await client.auth.getSession();
        this.session.set(data.session ?? null);
        if (data.session?.user) {
          await this.loadMyAccount();
        }
      } catch (err) {
        console.error('Auth init failed', err);
      } finally {
        this.isInitialized.set(true);
      }

      client.auth.onAuthStateChange(async (_event, nextSession) => {
        this.session.set(nextSession);
        if (nextSession?.user) {
          await this.loadMyAccount();
        } else {
          this.clearState();
        }
      });
    })();

    return this.initPromise;
  }

  private clearState(): void {
    this.myProfile.set(null);
    this.myContact.set(null);
    this.myPreferences.set(null);
    this.isAdmin.set(false);
  }

  async loadMyAccount(): Promise<void> {
    const uid = this.userId();
    if (!uid || !this.supabase.isConfigured) {
      this.clearState();
      return;
    }

    try {
      const [profileRes, contactRes, prefRes, adminRes] = await Promise.all([
        this.supabase.client.from('profiles').select('*').eq('user_id', uid).maybeSingle(),
        this.supabase.client.from('profile_contacts').select('*').eq('user_id', uid).maybeSingle(),
        this.supabase.client.from('partner_preferences').select('*').eq('user_id', uid).maybeSingle(),
        this.supabase.client.from('admins').select('user_id').eq('user_id', uid).maybeSingle(),
      ]);

      if (profileRes.error) throw profileRes.error;
      this.myProfile.set((profileRes.data as Profile) ?? null);
      this.myContact.set((contactRes.data as ProfileContact) ?? null);
      this.myPreferences.set((prefRes.data as PartnerPreferences) ?? null);
      this.isAdmin.set(!!adminRes.data);

      // Update last active timestamp silently
      this.supabase.client
        .from('profiles')
        .update({ last_active_at: new Date().toISOString() })
        .eq('user_id', uid)
        .then(() => {});
    } catch (err) {
      const parsed = parseAppError(err, 'loading account');
      this.toast.error(parsed.title, parsed.message);
    }
  }

  async signUp(input: SignUpInput): Promise<{ success: boolean; needsEmailVerification?: boolean }> {
    this.authLoading.set(true);
    try {
      const cleanPhone = input.phone.replace(/\D/g, '').slice(0, 10);
      const { data, error } = await this.supabase.client.auth.signUp({
        email: input.email.trim().toLowerCase(),
        password: input.password,
        options: {
          data: {
            full_name: input.fullName.trim(),
            gender: input.gender,
            created_for: input.createdFor,
            dob: input.dob,
            phone: cleanPhone.length === 10 ? cleanPhone : null,
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        this.session.set(data.session);
        await this.loadMyAccount();
        this.toast.success('Welcome to ShubhVivah!', 'Complete your biodata to find the best matches.');
        await this.router.navigate(['/onboarding']);
        return { success: true };
      }

      this.toast.info('Verify your email', 'Check your inbox to verify your account, then sign in.');
      return { success: true, needsEmailVerification: true };
    } catch (err) {
      const parsed = parseAppError(err, 'signup');
      this.toast.error(parsed.title, parsed.message);
      return { success: false };
    } finally {
      this.authLoading.set(false);
    }
  }

  async signIn(email: string, password: string): Promise<boolean> {
    this.authLoading.set(true);
    try {
      const { data, error } = await this.supabase.client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) throw error;

      this.session.set(data.session);
      await this.loadMyAccount();
      const target = this.myProfile()?.onboarding_completed ? '/discover' : '/onboarding';
      this.toast.success('Welcome back!', `Signed in as ${this.myProfile()?.full_name || 'Member'}`);
      await this.router.navigate([target]);
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'login');
      this.toast.error(parsed.title, parsed.message);
      return false;
    } finally {
      this.authLoading.set(false);
    }
  }

  async signOut(): Promise<void> {
    try {
      if (this.supabase.isConfigured) {
        await this.supabase.client.auth.signOut();
      }
    } catch (err) {
      console.error('Sign out error', err);
    } finally {
      this.session.set(null);
      this.clearState();
      this.toast.info('Signed out');
      await this.router.navigate(['/login']);
    }
  }
}
