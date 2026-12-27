import { Injectable } from '@angular/core';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly isConfigured: boolean;
  private readonly _client: SupabaseClient | null;

  constructor() {
    const url = (environment.supabaseUrl ?? '').trim();
    const key = (environment.supabaseAnonKey ?? '').trim();

    this.isConfigured =
      !!url &&
      !!key &&
      url.startsWith('https://') &&
      !url.includes('YOUR_SHUBHVIVAH_SUPABASE_URL') &&
      !key.includes('YOUR_SHUBHVIVAH_SUPABASE_ANON_KEY');

    this._client = this.isConfigured
      ? createClient(url, key, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        })
      : null;
  }

  get client(): SupabaseClient {
    if (!this._client) {
      throw new Error('Supabase is not configured. Update src/environments/environment.ts.');
    }
    return this._client;
  }

  get maybeClient(): SupabaseClient | null {
    return this._client;
  }

  getPhotoUrl(storagePath: string | null | undefined): string | null {
    if (!storagePath || !this._client) return null;
    if (storagePath.startsWith('http')) return storagePath;
    const { data } = this._client.storage.from('profile-photos').getPublicUrl(storagePath);
    return data.publicUrl;
  }
}
