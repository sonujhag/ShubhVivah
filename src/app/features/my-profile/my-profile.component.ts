import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  COMMUNITIES,
  DIETS,
  EDUCATIONS,
  HEIGHT_OPTIONS,
  INDIAN_STATES,
  MARITAL_STATUSES,
  MOTHER_TONGUES,
  OCCUPATIONS,
  RELIGIONS,
} from '../../core/constants/matrimony.constants';
import { Diet, MaritalStatus, PhotoPrivacy } from '../../core/models/matrimony.models';
import { AuthService } from '../../core/services/auth.service';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { ToastService } from '../../core/services/toast.service';
import { sanitizePhone10 } from '../../core/utils/date.utils';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [FormsModule, RouterLink, AvatarComponent, IconComponent],
  template: `
    <div class="max-w-3xl mx-auto space-y-5">
      <!-- Profile Summary Card -->
      <div class="bg-gradient-to-br from-rosebrand-950 via-[#6b0d2c] to-rosebrand-900 rounded-3xl p-5 text-white shadow-lg flex items-center gap-4">
        <app-avatar [profile]="auth.myProfile()" containerCls="w-16 h-16 rounded-2xl ring-2 ring-gold-400" textCls="text-xl" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <h1 class="text-lg font-extrabold truncate">{{ auth.myProfile()?.full_name }}</h1>
            @if (auth.myProfile()?.is_verified) {
              <app-icon name="verified" cls="w-4 h-4 text-sky-400 shrink-0" />
            }
          </div>
          <p class="text-xs text-rose-100/80">{{ auth.myProfile()?.profile_code }} · {{ auth.myProfile()?.city }}, {{ auth.myProfile()?.state }}</p>
          <p class="text-[11px] mt-1">
            @if (auth.myProfile()?.is_hidden) {
              <span class="rounded-full bg-amber-400 text-rosebrand-950 px-2 py-0.5 font-bold">Profile Hidden</span>
            } @else {
              <span class="rounded-full bg-emerald-400/20 text-emerald-200 px-2 py-0.5 font-semibold">Live &amp; Visible</span>
            }
          </p>
        </div>
        @if (auth.isAdmin()) {
          <a routerLink="/admin" class="rounded-xl bg-gold-400 text-rosebrand-950 px-3 py-2 text-xs font-bold shrink-0">
            Admin
          </a>
        }
      </div>

      <!-- Photo Manager -->
      <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-bold text-slate-900">My Photos ({{ matrimony.myPhotos().length }}/5)</h2>
            <p class="text-[11px] text-slate-500">Auto-compressed to ~150 KB for fast loading</p>
          </div>
          <label class="inline-flex items-center gap-1.5 rounded-xl bg-rosebrand-600 hover:bg-rosebrand-700 text-white px-3.5 py-2 text-xs font-semibold cursor-pointer shrink-0">
            <app-icon name="camera" cls="w-4 h-4" />
            {{ uploading() ? 'Uploading...' : 'Add Photo' }}
            <input type="file" accept="image/jpeg,image/png,image/webp" class="hidden" [disabled]="uploading()" (change)="onFileSelected($event)" />
          </label>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class="font-semibold text-slate-600">Photo Privacy:</span>
          <select [(ngModel)]="photoPrivacy" (change)="savePrivacy()" class="h-8 rounded-lg border border-slate-300 px-2 text-xs bg-white">
            <option value="all">Visible to all members</option>
            <option value="accepted_only">Accepted matches only</option>
          </select>
        </div>

        @if (matrimony.myPhotos().length > 0) {
          <div class="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            @for (ph of matrimony.myPhotos(); track ph.id) {
              <div class="relative rounded-2xl overflow-hidden border border-rose-200 aspect-square group">
                <img [src]="matrimony.getPhotoUrl(ph.storage_path)" alt="My photo" class="w-full h-full object-cover" />
                @if (ph.is_primary) {
                  <span class="absolute top-1 left-1 rounded bg-rosebrand-600 text-white text-[9px] font-bold px-1.5 py-0.5">Primary</span>
                }
                <div class="absolute inset-x-0 bottom-0 bg-black/60 p-1 flex items-center justify-center gap-1">
                  @if (!ph.is_primary) {
                    <button type="button" (click)="matrimony.setPrimaryPhoto(ph)" class="text-[9px] text-white font-semibold px-1">Main</button>
                  }
                  <button type="button" (click)="matrimony.deletePhoto(ph)" class="text-rose-300 p-0.5" aria-label="Delete photo">
                    <app-icon name="trash" cls="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </section>

      <!-- Edit Biodata -->
      <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5 space-y-3.5">
        <h2 class="text-sm font-bold text-slate-900">Edit Biodata &amp; Contact</h2>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Full Name</label>
            <input [(ngModel)]="fullName" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Private Phone (10 digits)</label>
            <input [(ngModel)]="phone" maxlength="10" (input)="onPhoneInput($event)" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Height</label>
            <select [(ngModel)]="height_cm" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (h of heights; track h.cm) { <option [ngValue]="h.cm">{{ h.label }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Marital Status</label>
            <select [(ngModel)]="marital_status" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (m of maritalStatuses; track m) { <option [value]="m">{{ m }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Religion</label>
            <select [(ngModel)]="religion" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (r of religions; track r) { <option [value]="r">{{ r }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Community</label>
            <select [(ngModel)]="community" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (c of communities; track c) { <option [value]="c">{{ c }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Mother Tongue</label>
            <select [(ngModel)]="mother_tongue" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (l of languages; track l) { <option [value]="l">{{ l }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">State</label>
            <select [(ngModel)]="state" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (s of states; track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">City</label>
            <input [(ngModel)]="city" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Education</label>
            <select [(ngModel)]="education" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (e of educations; track e) { <option [value]="e">{{ e }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Occupation</label>
            <select [(ngModel)]="occupation" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (o of occupations; track o) { <option [value]="o">{{ o }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Annual Income (LPA)</label>
            <input type="number" min="0" [(ngModel)]="annual_income_lpa" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Diet</label>
            <select [(ngModel)]="diet" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm bg-white">
              @for (d of diets; track d) { <option [value]="d">{{ d }}</option> }
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">About Me</label>
          <textarea [(ngModel)]="about_me" rows="3" class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"></textarea>
        </div>

        <label class="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
          <input type="checkbox" [(ngModel)]="is_hidden" class="w-4 h-4 rounded text-rosebrand-600" />
          Temporarily hide my profile (e.g. Match found / taking a break)
        </label>

        <button
          type="button"
          (click)="saveProfile()"
          [disabled]="saving()"
          class="w-full sm:w-auto px-6 h-11 rounded-xl bg-rosebrand-600 hover:bg-rosebrand-700 text-white text-sm font-semibold disabled:opacity-60"
        >
          {{ saving() ? 'Saving...' : 'Save Profile Changes' }}
        </button>
      </section>

      <!-- Partner Preferences -->
      <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5 space-y-3">
        <h2 class="text-sm font-bold text-slate-900">Partner Preferences (Used for Match %)</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Min Age</label>
            <input type="number" min="18" max="75" [(ngModel)]="prefMinAge" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Max Age</label>
            <input type="number" min="18" max="80" [(ngModel)]="prefMaxAge" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-sm" />
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">Religion</label>
            <select [(ngModel)]="prefReligion" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
              <option value="Open to All">Open to All</option>
              @for (r of religions; track r) { <option [value]="r">{{ r }}</option> }
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-600 mb-1">State</label>
            <select [(ngModel)]="prefState" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
              <option value="Open to All">Open to All</option>
              @for (s of states; track s) { <option [value]="s">{{ s }}</option> }
            </select>
          </div>
        </div>
        <button
          type="button"
          (click)="savePreferences()"
          class="px-5 h-10 rounded-xl bg-slate-900 text-white text-xs font-semibold"
        >
          Update Preferences
        </button>
      </section>

      <!-- Blocked Users -->
      @if (matrimony.myBlocks().length > 0) {
        <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5 space-y-2">
          <h2 class="text-sm font-bold text-slate-900">Blocked Members ({{ matrimony.myBlocks().length }})</h2>
          @for (b of matrimony.myBlocks(); track b.id) {
            <div class="flex items-center justify-between py-2 border-t border-slate-100 text-xs">
              <span class="text-slate-600 font-medium">Blocked User ({{ b.blocked_id.slice(0, 8) }})</span>
              <button type="button" (click)="matrimony.unblockUser(b.id)" class="text-rosebrand-600 font-semibold hover:underline">
                Unblock
              </button>
            </div>
          }
        </section>
      }
    </div>
  `,
})
export class MyProfileComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly matrimony = inject(MatrimonyService);
  private readonly toast = inject(ToastService);

  readonly heights = HEIGHT_OPTIONS;
  readonly maritalStatuses = MARITAL_STATUSES;
  readonly religions = RELIGIONS;
  readonly communities = COMMUNITIES;
  readonly languages = MOTHER_TONGUES;
  readonly states = INDIAN_STATES;
  readonly educations = EDUCATIONS;
  readonly occupations = OCCUPATIONS;
  readonly diets = DIETS;

  readonly uploading = signal(false);
  readonly saving = signal(false);

  fullName = '';
  phone = '';
  height_cm = 168;
  marital_status: MaritalStatus = 'Never Married';
  religion = 'Hindu';
  community = 'Open to All';
  mother_tongue = 'Hindi';
  state = 'Delhi';
  city = '';
  education = '';
  occupation = '';
  annual_income_lpa: number | null = null;
  diet: Diet = 'Vegetarian';
  about_me = '';
  photoPrivacy: PhotoPrivacy = 'all';
  is_hidden = false;

  prefMinAge = 21;
  prefMaxAge = 35;
  prefReligion = 'Open to All';
  prefState = 'Open to All';

  ngOnInit(): void {
    const p = this.auth.myProfile();
    if (p) {
      this.fullName = p.full_name;
      this.height_cm = p.height_cm ?? 168;
      this.marital_status = p.marital_status;
      this.religion = p.religion;
      this.community = p.community;
      this.mother_tongue = p.mother_tongue;
      this.state = p.state;
      this.city = p.city;
      this.education = p.education ?? '';
      this.occupation = p.occupation ?? '';
      this.annual_income_lpa = p.annual_income_lpa;
      this.diet = p.diet ?? 'Vegetarian';
      this.about_me = p.about_me ?? '';
      this.photoPrivacy = p.photo_privacy;
      this.is_hidden = p.is_hidden;
    }
    this.phone = this.auth.myContact()?.phone ?? '';
    const pref = this.auth.myPreferences();
    if (pref) {
      this.prefMinAge = pref.min_age;
      this.prefMaxAge = pref.max_age;
      this.prefReligion = pref.religions?.[0] ?? 'Open to All';
      this.prefState = pref.states?.[0] ?? 'Open to All';
    }
  }

  onPhoneInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    el.value = sanitizePhone10(el.value);
    this.phone = el.value;
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploading.set(true);
    await this.matrimony.uploadPhoto(file, this.photoPrivacy);
    this.uploading.set(false);
    input.value = '';
  }

  async savePrivacy(): Promise<void> {
    const ok = await this.matrimony.updateMyProfile({ photo_privacy: this.photoPrivacy });
    if (ok) this.toast.success('Photo privacy updated');
  }

  async saveProfile(): Promise<void> {
    if (this.fullName.trim().length < 2) {
      this.toast.warning('Invalid name', 'Full name must be at least 2 characters.');
      return;
    }
    if (this.phone && !/^[0-9]{10}$/.test(this.phone)) {
      this.toast.warning('Invalid phone', 'Enter a 10-digit mobile number.');
      return;
    }
    this.saving.set(true);
    const ok1 = await this.matrimony.updateMyProfile({
      full_name: this.fullName.trim(),
      height_cm: this.height_cm,
      marital_status: this.marital_status,
      religion: this.religion,
      community: this.community,
      mother_tongue: this.mother_tongue,
      state: this.state,
      city: this.city.trim() || this.state,
      education: this.education || null,
      occupation: this.occupation || null,
      annual_income_lpa: this.annual_income_lpa !== null && this.annual_income_lpa >= 0 ? this.annual_income_lpa : null,
      diet: this.diet,
      about_me: this.about_me.trim() || null,
      is_hidden: this.is_hidden,
      onboarding_completed: true,
    });
    const ok2 = await this.matrimony.updateMyContact({
      phone: this.phone || null,
      whatsapp: this.phone || null,
    });
    this.saving.set(false);
    if (ok1 && ok2) this.toast.success('Profile saved!');
  }

  async savePreferences(): Promise<void> {
    if (this.prefMaxAge < this.prefMinAge) {
      this.toast.warning('Invalid range', 'Max age must be >= min age.');
      return;
    }
    const ok = await this.matrimony.updateMyPreferences({
      min_age: this.prefMinAge,
      max_age: this.prefMaxAge,
      religions: [this.prefReligion],
      states: [this.prefState],
    });
    if (ok) this.toast.success('Partner preferences updated!');
  }
}
