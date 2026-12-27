import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  COMMUNITIES,
  DIETS,
  EDUCATIONS,
  FAMILY_STATUSES,
  FAMILY_TYPES,
  FAMILY_VALUES,
  HABITS,
  HEIGHT_OPTIONS,
  INDIAN_STATES,
  MARITAL_STATUSES,
  MOTHER_TONGUES,
  OCCUPATIONS,
  RELIGIONS,
} from '../../core/constants/matrimony.constants';
import { Diet, FamilyStatus, FamilyType, FamilyValues, Habit, MaritalStatus } from '../../core/models/matrimony.models';
import { AuthService } from '../../core/services/auth.service';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="min-h-screen bg-gradient-to-b from-rose-50 via-[#fffbfb] to-amber-50/40 px-4 py-6">
      <div class="max-w-lg mx-auto">
        <!-- Header & Progress -->
        <div class="text-center mb-5">
          <div class="inline-flex items-center gap-2 text-rosebrand-700 font-extrabold text-lg">
            <app-icon name="heart-filled" cls="w-5 h-5" />
            ShubhVivah
          </div>
          <h1 class="text-xl font-extrabold text-slate-900 mt-1">Complete Your Biodata</h1>
          <p class="text-xs text-slate-500 mt-0.5">Step {{ step() }} of 4 — Helps us show better matches</p>
          <div class="grid grid-cols-4 gap-1.5 mt-4">
            @for (s of [1, 2, 3, 4]; track s) {
              <div
                class="h-1.5 rounded-full transition-colors"
                [class]="s <= step() ? 'bg-rosebrand-600' : 'bg-rose-200'"
              ></div>
            }
          </div>
        </div>

        <div class="bg-white rounded-3xl shadow-card border border-rose-100 p-5 sm:p-6 space-y-4">
          @switch (step()) {
            @case (1) {
              <h2 class="text-base font-bold text-slate-900">Personal &amp; Community Details</h2>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Marital Status</label>
                  <select [(ngModel)]="marital_status" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                    @for (m of maritalStatuses; track m) { <option [value]="m">{{ m }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Height</label>
                  <select [(ngModel)]="height_cm" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                    @for (h of heights; track h.cm) { <option [ngValue]="h.cm">{{ h.label }}</option> }
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Religion</label>
                  <select [(ngModel)]="religion" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                    @for (r of religions; track r) { <option [value]="r">{{ r }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Community / Caste</label>
                  <select [(ngModel)]="community" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                    @for (c of communities; track c) { <option [value]="c">{{ c }}</option> }
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Mother Tongue</label>
                <select [(ngModel)]="mother_tongue" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                  @for (l of languages; track l) { <option [value]="l">{{ l }}</option> }
                </select>
              </div>
            }

            @case (2) {
              <h2 class="text-base font-bold text-slate-900">Location, Education &amp; Career</h2>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <select [(ngModel)]="state" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                    @for (s of states; track s) { <option [value]="s">{{ s }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input [(ngModel)]="city" placeholder="e.g. Delhi / Mumbai" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Highest Education</label>
                <select [(ngModel)]="education" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                  @for (e of educations; track e) { <option [value]="e">{{ e }}</option> }
                </select>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Occupation / Profession</label>
                <select [(ngModel)]="occupation" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                  @for (o of occupations; track o) { <option [value]="o">{{ o }}</option> }
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Company (Optional)</label>
                  <input [(ngModel)]="company" placeholder="e.g. TCS / Self" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Annual Income (LPA)</label>
                  <input type="number" min="0" [(ngModel)]="annual_income_lpa" placeholder="e.g. 12" class="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
              </div>
            }

            @case (3) {
              <h2 class="text-base font-bold text-slate-900">Family &amp; Lifestyle</h2>
              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Diet</label>
                  <select [(ngModel)]="diet" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                    @for (d of diets; track d) { <option [value]="d">{{ d }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Smoke</label>
                  <select [(ngModel)]="smoke" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                    @for (h of habits; track h) { <option [value]="h">{{ h }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Drink</label>
                  <select [(ngModel)]="drink" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                    @for (h of habits; track h) { <option [value]="h">{{ h }}</option> }
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Family Type</label>
                  <select [(ngModel)]="family_type" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                    @for (ft of familyTypes; track ft) { <option [value]="ft">{{ ft }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Values</label>
                  <select [(ngModel)]="family_values" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                    @for (fv of familyValues; track fv) { <option [value]="fv">{{ fv }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Status</label>
                  <select [(ngModel)]="family_status" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                    @for (fs of familyStatuses; track fs) { <option [value]="fs">{{ fs }}</option> }
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Father's Occupation</label>
                  <input [(ngModel)]="father_occupation" placeholder="Business / Govt Job" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Mother's Occupation</label>
                  <input [(ngModel)]="mother_occupation" placeholder="Homemaker / Teacher" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">About Me / Bio</label>
                <textarea
                  rows="3"
                  [(ngModel)]="about_me"
                  placeholder="Share a little about your personality, hobbies, and family..."
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                ></textarea>
              </div>
            }

            @case (4) {
              <h2 class="text-base font-bold text-slate-900">Partner Preferences &amp; Privacy</h2>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Min Age</label>
                  <input type="number" min="18" max="75" [(ngModel)]="prefMinAge" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Max Age</label>
                  <input type="number" min="18" max="80" [(ngModel)]="prefMaxAge" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Preferred Religion</label>
                  <select [(ngModel)]="prefReligion" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                    <option value="Open to All">Open to All</option>
                    @for (r of religions; track r) { <option [value]="r">{{ r }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Preferred State</label>
                  <select [(ngModel)]="prefState" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                    <option value="Open to All">Open to All</option>
                    @for (s of states; track s) { <option [value]="s">{{ s }}</option> }
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Photo Privacy</label>
                <select [(ngModel)]="photo_privacy" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                  <option value="all">Visible to all verified members</option>
                  <option value="accepted_only">Only visible to accepted matches</option>
                </select>
              </div>

              <div class="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                <p class="font-bold flex items-center gap-1.5">
                  <app-icon name="shield" cls="w-4 h-4 text-emerald-600" />
                  Your phone &amp; email are 100% private
                </p>
                <p class="mt-0.5 opacity-90">They are only shared after you accept someone's interest.</p>
              </div>
            }
          }

          <!-- Navigation -->
          <div class="flex gap-2.5 pt-2">
            @if (step() > 1) {
              <button type="button" (click)="step.set(step() - 1)" class="flex-1 h-11 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">
                Back
              </button>
            }
            @if (step() < 4) {
              <button type="button" (click)="step.set(step() + 1)" class="flex-1 h-11 rounded-xl bg-rosebrand-600 hover:bg-rosebrand-700 text-white text-sm font-semibold">
                Continue
              </button>
            } @else {
              <button
                type="button"
                (click)="finish()"
                [disabled]="saving()"
                class="flex-1 h-11 rounded-xl bg-gradient-to-r from-rosebrand-600 to-rosebrand-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                {{ saving() ? 'Saving...' : 'Complete & Explore Matches' }}
              </button>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class OnboardingComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly matrimony = inject(MatrimonyService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly step = signal(1);
  readonly saving = signal(false);

  readonly maritalStatuses = MARITAL_STATUSES;
  readonly heights = HEIGHT_OPTIONS;
  readonly religions = RELIGIONS;
  readonly communities = COMMUNITIES;
  readonly languages = MOTHER_TONGUES;
  readonly states = INDIAN_STATES;
  readonly educations = EDUCATIONS;
  readonly occupations = OCCUPATIONS;
  readonly diets = DIETS;
  readonly habits = HABITS;
  readonly familyTypes = FAMILY_TYPES;
  readonly familyValues = FAMILY_VALUES;
  readonly familyStatuses = FAMILY_STATUSES;

  marital_status: MaritalStatus = 'Never Married';
  height_cm = 168;
  religion = 'Hindu';
  community = 'Open to All';
  mother_tongue = 'Hindi';
  state = 'Delhi';
  city = 'New Delhi';
  education = 'B.Tech / B.E';
  occupation = 'Software Engineer / IT';
  company = '';
  annual_income_lpa: number | null = 10;
  diet: Diet = 'Vegetarian';
  smoke: Habit = 'No';
  drink: Habit = 'No';
  family_type: FamilyType = 'Nuclear';
  family_values: FamilyValues = 'Moderate';
  family_status: FamilyStatus = 'Middle Class';
  father_occupation = '';
  mother_occupation = '';
  about_me = '';
  photo_privacy: 'all' | 'accepted_only' = 'all';
  prefMinAge = 21;
  prefMaxAge = 32;
  prefReligion = 'Open to All';
  prefState = 'Open to All';

  ngOnInit(): void {
    const p = this.auth.myProfile();
    if (p) {
      this.marital_status = p.marital_status;
      this.height_cm = p.height_cm ?? (p.gender === 'Female' ? 160 : 173);
      this.religion = p.religion;
      this.community = p.community;
      this.mother_tongue = p.mother_tongue;
      this.state = p.state;
      this.city = p.city;
      this.education = p.education ?? 'B.Tech / B.E';
      this.occupation = p.occupation ?? 'Software Engineer / IT';
      this.company = p.company ?? '';
      this.annual_income_lpa = p.annual_income_lpa;
      this.diet = p.diet ?? 'Vegetarian';
      this.about_me = p.about_me ?? '';
      this.photo_privacy = p.photo_privacy;
    }
    const pref = this.auth.myPreferences();
    if (pref) {
      this.prefMinAge = pref.min_age;
      this.prefMaxAge = pref.max_age;
    }
  }

  async finish(): Promise<void> {
    if (this.prefMaxAge < this.prefMinAge) {
      this.toast.warning('Invalid Age Range', 'Max age must be greater than or equal to min age.');
      return;
    }
    this.saving.set(true);
    const pOk = await this.matrimony.updateMyProfile({
      marital_status: this.marital_status,
      height_cm: this.height_cm,
      religion: this.religion,
      community: this.community,
      mother_tongue: this.mother_tongue,
      state: this.state,
      city: this.city.trim() || this.state,
      education: this.education,
      occupation: this.occupation,
      company: this.company.trim() || null,
      annual_income_lpa: this.annual_income_lpa !== null && this.annual_income_lpa >= 0 ? this.annual_income_lpa : null,
      diet: this.diet,
      smoke: this.smoke,
      drink: this.drink,
      family_type: this.family_type,
      family_values: this.family_values,
      family_status: this.family_status,
      father_occupation: this.father_occupation.trim() || null,
      mother_occupation: this.mother_occupation.trim() || null,
      about_me: this.about_me.trim() || null,
      photo_privacy: this.photo_privacy,
      onboarding_completed: true,
    });

    await this.matrimony.updateMyPreferences({
      min_age: this.prefMinAge,
      max_age: this.prefMaxAge,
      religions: [this.prefReligion],
      states: [this.prefState],
    });

    this.saving.set(false);
    if (pOk) {
      this.toast.success('Profile ready!', 'Upload a photo anytime from your Profile tab.');
      await this.router.navigate(['/discover']);
    }
  }
}
