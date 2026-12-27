import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  COMMUNITIES,
  DIETS,
  INDIAN_STATES,
  MARITAL_STATUSES,
  MOTHER_TONGUES,
  RELIGIONS,
  formatHeight,
  formatIncome,
} from '../../core/constants/matrimony.constants';
import { Gender, Profile } from '../../core/models/matrimony.models';
import { AuthService } from '../../core/services/auth.service';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { calculateAge, formatTimeAgo } from '../../core/utils/date.utils';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';

type FeedTab = 'for-you' | 'new' | 'shortlisted' | 'viewed-me';

@Component({
  selector: 'app-discover',
  standalone: true,
  imports: [FormsModule, RouterLink, AvatarComponent, IconComponent],
  template: `
    <div class="space-y-4">
      <!-- Greeting Banner -->
      <div class="flex items-center justify-between gap-3">
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Discover Matches</h1>
          <p class="text-xs text-slate-500 mt-0.5">
            {{ filteredCandidates().length }} profile(s) · All communities across India
          </p>
        </div>
        <button
          type="button"
          (click)="filterOpen.set(true)"
          class="inline-flex items-center gap-1.5 rounded-xl bg-white border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rosebrand-700 shadow-card hover:bg-rose-50 shrink-0"
        >
          <app-icon name="filter" cls="w-4 h-4" />
          Filters
          @if (activeFilterCount() > 0) {
            <span class="w-4 h-4 rounded-full bg-rosebrand-600 text-white text-[10px] flex items-center justify-center">
              {{ activeFilterCount() }}
            </span>
          }
        </button>
      </div>

      <!-- Search -->
      <div class="relative">
        <app-icon name="search" cls="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
          placeholder="Search name, city, community, profession or SV ID..."
          class="w-full h-11 pl-10 pr-9 rounded-2xl border border-rose-100 bg-white text-sm shadow-card focus:outline-none focus:ring-2 focus:ring-rosebrand-400"
        />
        @if (search()) {
          <button type="button" (click)="search.set('')" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
            <app-icon name="x" cls="w-4 h-4" />
          </button>
        }
      </div>

      <!-- Tabs -->
      <div class="flex items-center gap-2 overflow-x-auto pb-1">
        @for (t of tabs; track t.id) {
          <button
            type="button"
            (click)="activeTab.set(t.id)"
            class="rounded-full px-4 py-1.5 text-xs font-semibold shrink-0 transition-colors"
            [class]="activeTab() === t.id
              ? 'bg-rosebrand-600 text-white shadow-sm'
              : 'bg-white border border-rose-100 text-slate-600 hover:border-rosebrand-300'"
          >
            {{ t.label }}
          </button>
        }
      </div>

      <!-- Profile Photo Prompt if missing -->
      @if (!auth.myProfile()?.primary_photo_path) {
        <a
          routerLink="/my-profile"
          class="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-rose-50 to-amber-50 border border-rose-200 p-3.5 text-xs"
        >
          <div class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-rosebrand-600 text-white flex items-center justify-center shrink-0">
              <app-icon name="camera" cls="w-4 h-4" />
            </span>
            <div>
              <p class="font-bold text-slate-900">Add a profile photo</p>
              <p class="text-slate-600">Profiles with photos get 5× more interests!</p>
            </div>
          </div>
          <span class="font-bold text-rosebrand-700 shrink-0">Upload →</span>
        </a>
      }

      <!-- Feed Grid -->
      @if (matrimony.loading() && !matrimony.hasLoaded()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (i of [1, 2, 3]; track i) {
            <div class="h-80 rounded-3xl bg-white border border-rose-100 animate-pulse"></div>
          }
        </div>
      } @else if (filteredCandidates().length === 0) {
        <div class="bg-white rounded-3xl border border-rose-100 p-10 text-center">
          <app-icon name="heart" cls="w-10 h-10 text-rose-200 mx-auto mb-2" />
          <p class="text-sm font-bold text-slate-800">No profiles matched yet</p>
          <p class="text-xs text-slate-500 mt-1">
            {{ matrimony.candidates().length === 0
              ? 'New members will appear here as soon as they join ShubhVivah.'
              : 'Try broadening your filters or search query.' }}
          </p>
          @if (activeFilterCount() > 0) {
            <button
              type="button"
              (click)="resetFilters()"
              class="mt-4 rounded-xl bg-rosebrand-600 text-white px-4 py-2 text-xs font-semibold"
            >
              Reset Filters
            </button>
          }
        </div>
      } @else {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (p of filteredCandidates(); track p.user_id) {
            <article class="bg-white rounded-3xl border border-rose-100/90 shadow-card overflow-hidden flex flex-col">
              <!-- Photo Header -->
              <a [routerLink]="['/profile', p.user_id]" class="relative block h-64 overflow-hidden">
                <app-avatar [profile]="p" containerCls="w-full h-full" textCls="text-4xl" />
                <div class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/35 to-transparent"></div>

                <!-- Top Badges -->
                <div class="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                  <span class="rounded-full bg-white/95 backdrop-blur px-2.5 py-0.5 text-[11px] font-extrabold text-rosebrand-700 shadow-sm">
                    {{ getMatch(p).score }}% Match
                  </span>
                  <button
                    type="button"
                    (click)="toggleShortlist($event, p.user_id)"
                    class="w-8 h-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm"
                    [attr.aria-label]="isShortlisted(p.user_id) ? 'Remove shortlist' : 'Shortlist'"
                  >
                    <app-icon
                      [name]="isShortlisted(p.user_id) ? 'star-filled' : 'star'"
                      [cls]="isShortlisted(p.user_id) ? 'w-4 h-4 text-gold-500' : 'w-4 h-4 text-slate-600'"
                    />
                  </button>
                </div>

                <!-- Name Overlay -->
                <div class="absolute bottom-3 left-3 right-3 text-white">
                  <div class="flex items-center gap-1.5">
                    <h3 class="text-base font-extrabold leading-tight truncate">{{ p.full_name }}</h3>
                    @if (p.is_verified) {
                      <app-icon name="verified" cls="w-4 h-4 text-sky-400 shrink-0" />
                    }
                  </div>
                  <p class="text-xs text-white/90 mt-0.5">
                    {{ age(p.dob) }} yrs · {{ formatHeight(p.height_cm) }} · {{ p.marital_status }}
                  </p>
                </div>
              </a>

              <!-- Details -->
              <div class="p-4 flex-1 flex flex-col justify-between gap-3">
                <div class="space-y-1.5 text-xs text-slate-600">
                  <p class="flex items-center gap-1.5 truncate">
                    <app-icon name="sparkles" cls="w-3.5 h-3.5 text-rosebrand-500 shrink-0" />
                    <span class="truncate">{{ p.religion }} · {{ p.community }} · {{ p.mother_tongue }}</span>
                  </p>
                  <p class="flex items-center gap-1.5 truncate">
                    <app-icon name="location" cls="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span class="truncate">{{ p.city }}, {{ p.state }}</span>
                  </p>
                  @if (p.occupation || p.education) {
                    <p class="flex items-center gap-1.5 truncate">
                      <app-icon name="briefcase" cls="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span class="truncate">{{ p.occupation || p.education }} · {{ formatIncome(p.annual_income_lpa) }}</span>
                    </p>
                  }
                  <p class="text-[10px] text-slate-400 pt-0.5">
                    Active {{ formatTimeAgo(p.last_active_at) }} · {{ p.profile_code }}
                  </p>
                </div>

                <!-- Actions -->
                <div class="grid grid-cols-2 gap-2 pt-1">
                  <a
                    [routerLink]="['/profile', p.user_id]"
                    class="h-9 rounded-xl border border-rose-200 text-rosebrand-700 hover:bg-rose-50 text-xs font-semibold flex items-center justify-center"
                  >
                    View Profile
                  </a>
                  @if (getInterestStatus(p.user_id) === 'accepted') {
                    <a
                      routerLink="/messages"
                      class="h-9 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <app-icon name="message" cls="w-3.5 h-3.5" />
                      Chat
                    </a>
                  } @else if (getInterestStatus(p.user_id) === 'pending') {
                    <button
                      type="button"
                      disabled
                      class="h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold"
                    >
                      Interest Sent
                    </button>
                  } @else {
                    <button
                      type="button"
                      (click)="sendInterest(p.user_id)"
                      [disabled]="sendingTo() === p.user_id"
                      class="h-9 rounded-xl bg-rosebrand-600 hover:bg-rosebrand-700 text-white text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-60"
                    >
                      <app-icon name="heart" cls="w-3.5 h-3.5" />
                      Send Interest
                    </button>
                  }
                </div>
              </div>
            </article>
          }
        </div>
      }

      <!-- Filter Bottom Sheet / Modal -->
      @if (filterOpen()) {
        <div class="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div class="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 max-h-[88vh] overflow-y-auto space-y-3.5">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-bold text-slate-900">Filter Matches</h3>
              <button type="button" (click)="filterOpen.set(false)" class="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100">
                <app-icon name="x" cls="w-5 h-5" />
              </button>
            </div>

            <div class="grid grid-cols-3 gap-2.5">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Looking For</label>
                <select [ngModel]="genderFilter()" (ngModelChange)="genderFilter.set($event)" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                  <option value="All">All</option>
                  <option value="Female">Bride (Female)</option>
                  <option value="Male">Groom (Male)</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Min Age</label>
                <input type="number" min="18" max="75" [ngModel]="minAge()" (ngModelChange)="minAge.set(+$event || 18)" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-xs" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Max Age</label>
                <input type="number" min="18" max="80" [ngModel]="maxAge()" (ngModelChange)="maxAge.set(+$event || 80)" class="w-full h-10 rounded-xl border border-slate-300 px-2.5 text-xs" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Religion</label>
                <select [ngModel]="religionFilter()" (ngModelChange)="religionFilter.set($event)" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                  <option value="All">All Religions</option>
                  @for (r of religions; track r) { <option [value]="r">{{ r }}</option> }
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Community</label>
                <select [ngModel]="communityFilter()" (ngModelChange)="communityFilter.set($event)" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                  <option value="All">All Communities</option>
                  @for (c of communities; track c) { <option [value]="c">{{ c }}</option> }
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Mother Tongue</label>
                <select [ngModel]="languageFilter()" (ngModelChange)="languageFilter.set($event)" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                  <option value="All">All Languages</option>
                  @for (l of languages; track l) { <option [value]="l">{{ l }}</option> }
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">State</label>
                <select [ngModel]="stateFilter()" (ngModelChange)="stateFilter.set($event)" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                  <option value="All">All States</option>
                  @for (s of states; track s) { <option [value]="s">{{ s }}</option> }
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Marital Status</label>
                <select [ngModel]="maritalFilter()" (ngModelChange)="maritalFilter.set($event)" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                  <option value="All">Any</option>
                  @for (m of maritalStatuses; track m) { <option [value]="m">{{ m }}</option> }
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Diet</label>
                <select [ngModel]="dietFilter()" (ngModelChange)="dietFilter.set($event)" class="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white">
                  <option value="All">Any</option>
                  @for (d of diets; track d) { <option [value]="d">{{ d }}</option> }
                </select>
              </div>
            </div>

            <label class="flex items-center gap-2 pt-1 cursor-pointer">
              <input type="checkbox" [ngModel]="verifiedOnly()" (ngModelChange)="verifiedOnly.set($event)" class="w-4 h-4 rounded text-rosebrand-600" />
              <span class="text-xs font-semibold text-slate-700">Verified profiles only</span>
            </label>

            <div class="flex gap-2.5 pt-2">
              <button type="button" (click)="resetFilters()" class="flex-1 h-10 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">
                Reset
              </button>
              <button type="button" (click)="filterOpen.set(false)" class="flex-1 h-10 rounded-xl bg-rosebrand-600 text-white text-xs font-semibold">
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class DiscoverComponent {
  readonly auth = inject(AuthService);
  readonly matrimony = inject(MatrimonyService);
  private readonly router = inject(Router);

  readonly religions = RELIGIONS;
  readonly communities = COMMUNITIES;
  readonly languages = MOTHER_TONGUES;
  readonly states = INDIAN_STATES;
  readonly maritalStatuses = MARITAL_STATUSES;
  readonly diets = DIETS;

  readonly formatHeight = formatHeight;
  readonly formatIncome = formatIncome;
  readonly formatTimeAgo = formatTimeAgo;
  readonly age = calculateAge;

  readonly tabs: { id: FeedTab; label: string }[] = [
    { id: 'for-you', label: 'For You' },
    { id: 'new', label: 'New Members' },
    { id: 'shortlisted', label: 'Shortlisted' },
    { id: 'viewed-me', label: 'Viewed Me' },
  ];

  readonly activeTab = signal<FeedTab>('for-you');
  readonly filterOpen = signal(false);
  readonly sendingTo = signal<string | null>(null);

  readonly search = signal('');
  readonly genderFilter = signal<Gender | 'All'>('All');
  readonly minAge = signal(18);
  readonly maxAge = signal(60);
  readonly religionFilter = signal('All');
  readonly communityFilter = signal('All');
  readonly languageFilter = signal('All');
  readonly stateFilter = signal('All');
  readonly maritalFilter = signal('All');
  readonly dietFilter = signal('All');
  readonly verifiedOnly = signal(false);

  readonly activeFilterCount = computed(() => {
    let c = 0;
    if (this.genderFilter() !== 'All') c++;
    if (this.minAge() !== 18 || this.maxAge() !== 60) c++;
    if (this.religionFilter() !== 'All') c++;
    if (this.communityFilter() !== 'All') c++;
    if (this.languageFilter() !== 'All') c++;
    if (this.stateFilter() !== 'All') c++;
    if (this.maritalFilter() !== 'All') c++;
    if (this.dietFilter() !== 'All') c++;
    if (this.verifiedOnly()) c++;
    return c;
  });

  readonly filteredCandidates = computed<Profile[]>(() => {
    const tab = this.activeTab();
    const myGender = this.auth.myProfile()?.gender;
    const defaultOpposite =
      myGender === 'Male' ? 'Female' : myGender === 'Female' ? 'Male' : 'All';

    let list = [...this.matrimony.candidates()];

    if (tab === 'shortlisted') {
      const ids = this.matrimony.shortlistedIds();
      list = list.filter((p) => ids.has(p.user_id));
    } else if (tab === 'viewed-me') {
      const viewerIds = new Set(this.matrimony.viewsReceived().map((v) => v.viewer_id));
      list = list.filter((p) => viewerIds.has(p.user_id));
    }

    const q = this.search().trim().toLowerCase();
    const gFilter = this.genderFilter() !== 'All' ? this.genderFilter() : tab === 'for-you' ? defaultOpposite : 'All';

    list = list.filter((p) => {
      if (gFilter !== 'All' && p.gender !== gFilter) return false;
      const a = calculateAge(p.dob);
      if (a < this.minAge() || a > this.maxAge()) return false;
      if (this.religionFilter() !== 'All' && p.religion !== this.religionFilter()) return false;
      if (this.communityFilter() !== 'All' && p.community !== this.communityFilter()) return false;
      if (this.languageFilter() !== 'All' && p.mother_tongue !== this.languageFilter()) return false;
      if (this.stateFilter() !== 'All' && p.state !== this.stateFilter()) return false;
      if (this.maritalFilter() !== 'All' && p.marital_status !== this.maritalFilter()) return false;
      if (this.dietFilter() !== 'All' && p.diet !== this.dietFilter()) return false;
      if (this.verifiedOnly() && !p.is_verified) return false;

      if (q) {
        const hay = `${p.full_name} ${p.city} ${p.state} ${p.community} ${p.religion} ${p.occupation ?? ''} ${p.profile_code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (tab === 'for-you') {
      list.sort((a, b) => this.getMatch(b).score - this.getMatch(a).score);
    } else if (tab === 'new') {
      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }

    return list;
  });

  getMatch(p: Profile) {
    return this.matrimony.getMatchScore(p);
  }

  isShortlisted(userId: string): boolean {
    return this.matrimony.shortlistedIds().has(userId);
  }

  getInterestStatus(userId: string): 'none' | 'pending' | 'accepted' | 'declined' {
    return this.matrimony.getInterestWith(userId)?.status ?? 'none';
  }

  async toggleShortlist(ev: Event, userId: string): Promise<void> {
    ev.preventDefault();
    ev.stopPropagation();
    await this.matrimony.toggleShortlist(userId);
  }

  async sendInterest(userId: string): Promise<void> {
    this.sendingTo.set(userId);
    await this.matrimony.sendInterest(userId);
    this.sendingTo.set(null);
  }

  resetFilters(): void {
    this.genderFilter.set('All');
    this.minAge.set(18);
    this.maxAge.set(60);
    this.religionFilter.set('All');
    this.communityFilter.set('All');
    this.languageFilter.set('All');
    this.stateFilter.set('All');
    this.maritalFilter.set('All');
    this.dietFilter.set('All');
    this.verifiedOnly.set(false);
  }
}
