import { Injectable, computed, inject, signal } from '@angular/core';
import {
  BlockRecord,
  Interest,
  PartnerPreferences,
  PhotoPrivacy,
  Profile,
  ProfileContact,
  ProfilePhoto,
  ProfileView,
  ReportReason,
  ReportRecord,
  Shortlist,
} from '../models/matrimony.models';
import { parseAppError } from '../utils/error.utils';
import { compressImageFile } from '../utils/image.utils';
import { computeMatchScore } from '../utils/match.utils';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class MatrimonyService {
  private readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly allProfiles = signal<Profile[]>([]);
  readonly interests = signal<Interest[]>([]);
  readonly shortlists = signal<Shortlist[]>([]);
  readonly viewsReceived = signal<ProfileView[]>([]);
  readonly myPhotos = signal<ProfilePhoto[]>([]);
  readonly myBlocks = signal<BlockRecord[]>([]);
  readonly loading = signal<boolean>(false);
  readonly hasLoaded = signal<boolean>(false);

  // Derived helper maps
  readonly profileMap = computed(() => {
    const map = new Map<string, Profile>();
    for (const p of this.allProfiles()) {
      map.set(p.user_id, p);
    }
    const me = this.auth.myProfile();
    if (me) map.set(me.user_id, me);
    return map;
  });

  readonly shortlistedIds = computed(
    () => new Set(this.shortlists().map((s) => s.target_user_id))
  );

  readonly receivedPendingInterests = computed(() => {
    const uid = this.auth.userId();
    return this.interests().filter((i) => i.receiver_id === uid && i.status === 'pending');
  });

  readonly sentInterests = computed(() => {
    const uid = this.auth.userId();
    return this.interests().filter((i) => i.sender_id === uid);
  });

  readonly acceptedMatches = computed(() => {
    const uid = this.auth.userId();
    return this.interests().filter(
      (i) => i.status === 'accepted' && (i.sender_id === uid || i.receiver_id === uid)
    );
  });

  readonly acceptedMatchUserIds = computed(() => {
    const uid = this.auth.userId();
    const set = new Set<string>();
    for (const i of this.acceptedMatches()) {
      set.add(i.sender_id === uid ? i.receiver_id : i.sender_id);
    }
    return set;
  });

  // Candidate profiles excluding myself
  readonly candidates = computed(() => {
    const uid = this.auth.userId();
    return this.allProfiles().filter((p) => p.user_id !== uid && !p.is_hidden && !p.is_suspended);
  });

  clear(): void {
    this.allProfiles.set([]);
    this.interests.set([]);
    this.shortlists.set([]);
    this.viewsReceived.set([]);
    this.myPhotos.set([]);
    this.myBlocks.set([]);
    this.hasLoaded.set(false);
  }

  async loadAll(force = false): Promise<void> {
    const uid = this.auth.userId();
    if (!uid || !this.supabase.isConfigured) return;
    if (this.hasLoaded() && !force) return;

    this.loading.set(true);
    try {
      const [profilesRes, interestsRes, shortlistsRes, viewsRes, photosRes, blocksRes] =
        await Promise.all([
          this.supabase.client
            .from('profiles')
            .select('*')
            .order('last_active_at', { ascending: false })
            .limit(250),
          this.supabase.client
            .from('interests')
            .select('*')
            .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
            .order('created_at', { ascending: false }),
          this.supabase.client
            .from('shortlists')
            .select('*')
            .eq('user_id', uid)
            .order('created_at', { ascending: false }),
          this.supabase.client
            .from('profile_views')
            .select('*')
            .eq('viewed_id', uid)
            .order('viewed_at', { ascending: false })
            .limit(50),
          this.supabase.client
            .from('profile_photos')
            .select('*')
            .eq('user_id', uid)
            .order('is_primary', { ascending: false })
            .order('created_at', { ascending: false }),
          this.supabase.client
            .from('blocks')
            .select('*')
            .eq('blocker_id', uid),
        ]);

      if (profilesRes.error) throw profilesRes.error;
      if (interestsRes.error) throw interestsRes.error;
      if (shortlistsRes.error) throw shortlistsRes.error;
      if (viewsRes.error) throw viewsRes.error;
      if (photosRes.error) throw photosRes.error;
      if (blocksRes.error) throw blocksRes.error;

      this.allProfiles.set((profilesRes.data ?? []) as Profile[]);
      this.interests.set((interestsRes.data ?? []) as Interest[]);
      this.shortlists.set((shortlistsRes.data ?? []) as Shortlist[]);
      this.viewsReceived.set((viewsRes.data ?? []) as ProfileView[]);
      this.myPhotos.set((photosRes.data ?? []) as ProfilePhoto[]);
      this.myBlocks.set((blocksRes.data ?? []) as BlockRecord[]);
      this.hasLoaded.set(true);
    } catch (err) {
      const parsed = parseAppError(err, 'loading profiles');
      this.toast.error(parsed.title, parsed.message);
    } finally {
      this.loading.set(false);
    }
  }

  getMatchScore(candidate: Profile) {
    return computeMatchScore(candidate, this.auth.myPreferences());
  }

  getInterestWith(otherUserId: string): Interest | null {
    const uid = this.auth.userId();
    return (
      this.interests().find(
        (i) =>
          (i.sender_id === uid && i.receiver_id === otherUserId) ||
          (i.sender_id === otherUserId && i.receiver_id === uid)
      ) ?? null
    );
  }

  canSeePhoto(profile: Profile): boolean {
    const uid = this.auth.userId();
    if (!profile.primary_photo_path) return false;
    if (profile.user_id === uid || this.auth.isAdmin()) return true;
    if (profile.photo_privacy === 'all') return true;
    return this.acceptedMatchUserIds().has(profile.user_id);
  }

  getPhotoUrl(path: string | null | undefined): string | null {
    return this.supabase.getPhotoUrl(path);
  }

  // --------------------------------------------------------------------------
  // PROFILE / CONTACT / PREFERENCES UPDATES
  // --------------------------------------------------------------------------

  async updateMyProfile(updates: Partial<Profile>): Promise<boolean> {
    const uid = this.auth.userId();
    if (!uid) return false;
    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .update(updates)
        .eq('user_id', uid)
        .select()
        .single();
      if (error) throw error;
      this.auth.myProfile.set(data as Profile);
      this.allProfiles.update((list) => {
        const exists = list.some((p) => p.user_id === uid);
        return exists
          ? list.map((p) => (p.user_id === uid ? (data as Profile) : p))
          : [data as Profile, ...list];
      });
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'saving profile');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async updateMyContact(updates: Partial<ProfileContact>): Promise<boolean> {
    const uid = this.auth.userId();
    if (!uid) return false;
    try {
      const { data, error } = await this.supabase.client
        .from('profile_contacts')
        .upsert({ user_id: uid, ...updates })
        .select()
        .single();
      if (error) throw error;
      this.auth.myContact.set(data as ProfileContact);
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'saving contact');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async updateMyPreferences(updates: Partial<PartnerPreferences>): Promise<boolean> {
    const uid = this.auth.userId();
    if (!uid) return false;
    try {
      const { data, error } = await this.supabase.client
        .from('partner_preferences')
        .upsert({ user_id: uid, ...updates })
        .select()
        .single();
      if (error) throw error;
      this.auth.myPreferences.set(data as PartnerPreferences);
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'saving preferences');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // PHOTO MANAGEMENT (auto-compresses to ~150 KB!)
  // --------------------------------------------------------------------------

  async uploadPhoto(file: File, visibility: PhotoPrivacy = 'all'): Promise<boolean> {
    const uid = this.auth.userId();
    if (!uid) return false;
    if (this.myPhotos().length >= 5) {
      this.toast.warning('Photo limit reached', 'You can upload up to 5 photos.');
      return false;
    }

    try {
      const compressed = await compressImageFile(file, 1080, 0.78);
      const path = `${uid}/${Date.now()}.jpg`;

      const { error: uploadErr } = await this.supabase.client.storage
        .from('profile-photos')
        .upload(path, compressed, { contentType: 'image/jpeg', upsert: false });

      if (uploadErr) throw uploadErr;

      const isPrimary = this.myPhotos().length === 0;
      const { data, error: rowErr } = await this.supabase.client
        .from('profile_photos')
        .insert({
          user_id: uid,
          storage_path: path,
          is_primary: isPrimary,
          visibility,
        })
        .select()
        .single();

      if (rowErr) throw rowErr;

      this.myPhotos.update((list) => [data as ProfilePhoto, ...list]);
      if (isPrimary) {
        await this.updateMyProfile({ primary_photo_path: path, photo_privacy: visibility });
      }
      this.toast.success('Photo uploaded', 'Auto-optimized for fast mobile loading.');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'uploading photo');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async setPrimaryPhoto(photo: ProfilePhoto): Promise<boolean> {
    const uid = this.auth.userId();
    if (!uid) return false;
    try {
      await this.supabase.client
        .from('profile_photos')
        .update({ is_primary: false })
        .eq('user_id', uid);
      const { error } = await this.supabase.client
        .from('profile_photos')
        .update({ is_primary: true })
        .eq('id', photo.id);
      if (error) throw error;

      this.myPhotos.update((list) =>
        list.map((p) => ({ ...p, is_primary: p.id === photo.id }))
      );
      await this.updateMyProfile({ primary_photo_path: photo.storage_path });
      this.toast.success('Primary photo updated');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'setting primary photo');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async deletePhoto(photo: ProfilePhoto): Promise<boolean> {
    try {
      await this.supabase.client.storage.from('profile-photos').remove([photo.storage_path]);
      const { error } = await this.supabase.client
        .from('profile_photos')
        .delete()
        .eq('id', photo.id);
      if (error) throw error;

      const remaining = this.myPhotos().filter((p) => p.id !== photo.id);
      this.myPhotos.set(remaining);

      if (photo.is_primary) {
        const nextPrimary = remaining[0] ?? null;
        if (nextPrimary) {
          await this.setPrimaryPhoto(nextPrimary);
        } else {
          await this.updateMyProfile({ primary_photo_path: null });
        }
      }
      this.toast.success('Photo removed');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'deleting photo');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // PROFILE DETAIL, VIEWS & CONTACTS (strict RLS)
  // --------------------------------------------------------------------------

  async fetchProfileById(userId: string): Promise<Profile | null> {
    try {
      const { data, error } = await this.supabase.client
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        this.supabase.client.rpc('record_profile_view', { p_viewed_id: userId }).then(() => {});
      }
      return (data as Profile) ?? null;
    } catch (err) {
      const parsed = parseAppError(err, 'loading profile');
      this.toast.error(parsed.title, parsed.message);
      return null;
    }
  }

  async fetchPhotosForUser(userId: string): Promise<ProfilePhoto[]> {
    const { data } = await this.supabase.client
      .from('profile_photos')
      .select('*')
      .eq('user_id', userId)
      .order('is_primary', { ascending: false });
    return (data ?? []) as ProfilePhoto[];
  }

  async fetchContactIfAuthorized(userId: string): Promise<ProfileContact | null> {
    const { data } = await this.supabase.client
      .from('profile_contacts')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    return (data as ProfileContact) ?? null;
  }

  // --------------------------------------------------------------------------
  // INTERESTS & SHORTLISTS
  // --------------------------------------------------------------------------

  async sendInterest(receiverId: string, message?: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase.client.rpc('send_interest', {
        p_receiver_id: receiverId,
        p_message: message?.trim() || null,
      });
      if (error) throw error;
      this.interests.update((list) => [data as Interest, ...list]);
      this.toast.success('Interest sent!', 'You will unlock chat & contact once they accept.');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'sending interest');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async respondInterest(interestId: string, action: 'accepted' | 'declined'): Promise<boolean> {
    try {
      const { data, error } = await this.supabase.client.rpc('respond_interest', {
        p_interest_id: interestId,
        p_action: action,
      });
      if (error) throw error;
      this.interests.update((list) =>
        list.map((i) => (i.id === interestId ? (data as Interest) : i))
      );
      if (action === 'accepted') {
        this.toast.success('Match accepted!', 'Chat & contact details are now unlocked.');
      } else {
        this.toast.info('Interest declined');
      }
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'responding to interest');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async cancelInterest(interestId: string): Promise<boolean> {
    try {
      const { error } = await this.supabase.client
        .from('interests')
        .delete()
        .eq('id', interestId);
      if (error) throw error;
      this.interests.update((list) => list.filter((i) => i.id !== interestId));
      this.toast.info('Interest cancelled');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'cancelling interest');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async toggleShortlist(targetUserId: string): Promise<void> {
    const uid = this.auth.userId();
    if (!uid) return;
    const existing = this.shortlists().find((s) => s.target_user_id === targetUserId);
    try {
      if (existing) {
        const { error } = await this.supabase.client
          .from('shortlists')
          .delete()
          .eq('id', existing.id);
        if (error) throw error;
        this.shortlists.update((list) => list.filter((s) => s.id !== existing.id));
        this.toast.info('Removed from shortlist');
      } else {
        const { data, error } = await this.supabase.client
          .from('shortlists')
          .insert({ user_id: uid, target_user_id: targetUserId })
          .select()
          .single();
        if (error) throw error;
        this.shortlists.update((list) => [data as Shortlist, ...list]);
        this.toast.success('Shortlisted!', 'Saved to your shortlist tab.');
      }
    } catch (err) {
      const parsed = parseAppError(err, 'updating shortlist');
      this.toast.error(parsed.title, parsed.message);
    }
  }

  // --------------------------------------------------------------------------
  // SAFETY: BLOCK & REPORT
  // --------------------------------------------------------------------------

  async blockUser(targetUserId: string): Promise<boolean> {
    try {
      const { error } = await this.supabase.client.rpc('block_user', {
        p_target_id: targetUserId,
      });
      if (error) throw error;
      await this.loadAll(true);
      this.toast.info('Member blocked', 'They can no longer view or contact you.');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'blocking user');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async unblockUser(blockId: string): Promise<boolean> {
    try {
      const { error } = await this.supabase.client.from('blocks').delete().eq('id', blockId);
      if (error) throw error;
      await this.loadAll(true);
      this.toast.success('User unblocked');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'unblocking user');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async reportUser(targetUserId: string, reason: ReportReason, details?: string): Promise<boolean> {
    const uid = this.auth.userId();
    if (!uid) return false;
    try {
      const { error } = await this.supabase.client.from('reports').insert({
        reporter_id: uid,
        reported_id: targetUserId,
        reason,
        details: details?.trim() || null,
      });
      if (error) throw error;
      this.toast.success('Report submitted', 'Our safety team will review this profile.');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'submitting report');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // ADMIN MODERATION
  // --------------------------------------------------------------------------

  async adminFetchReports(): Promise<ReportRecord[]> {
    const { data, error } = await this.supabase.client
      .from('reports')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as ReportRecord[];
  }

  async adminUpdateProfileFlag(
    targetUserId: string,
    updates: { is_verified?: boolean; is_suspended?: boolean }
  ): Promise<boolean> {
    try {
      const { error } = await this.supabase.client
        .from('profiles')
        .update(updates)
        .eq('user_id', targetUserId);
      if (error) throw error;
      await this.loadAll(true);
      this.toast.success('Member status updated');
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'updating member');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  async adminUpdateReportStatus(
    reportId: string,
    status: ReportRecord['status']
  ): Promise<boolean> {
    try {
      const { error } = await this.supabase.client
        .from('reports')
        .update({ status })
        .eq('id', reportId);
      if (error) throw error;
      this.toast.success('Report marked as ' + status);
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'updating report');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }
}
