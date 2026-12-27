import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  REPORT_REASONS,
  formatHeight,
  formatIncome,
} from '../../core/constants/matrimony.constants';
import {
  MatchScoreResult,
  Profile,
  ProfileContact,
  ProfilePhoto,
  ReportReason,
} from '../../core/models/matrimony.models';
import { AuthService } from '../../core/services/auth.service';
import { ChatService } from '../../core/services/chat.service';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { buildWhatsAppConnectUrl, calculateAge } from '../../core/utils/date.utils';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-profile-detail',
  standalone: true,
  imports: [FormsModule, AvatarComponent, IconComponent],
  template: `
    <div class="max-w-3xl mx-auto space-y-4">
      <button
        type="button"
        (click)="goBack()"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rosebrand-700"
      >
        <app-icon name="arrow-left" cls="w-4 h-4" />
        Back to Matches
      </button>

      @if (loading()) {
        <div class="bg-white rounded-3xl h-96 animate-pulse border border-rose-100"></div>
      } @else if (!profile()) {
        <div class="bg-white rounded-3xl p-8 text-center border border-rose-100">
          <p class="text-sm font-bold text-slate-800">Profile unavailable</p>
          <p class="text-xs text-slate-500 mt-1">This profile may be hidden, blocked, or removed.</p>
        </div>
      } @else {
        @let p = profile()!;
        <!-- Hero Card -->
        <div class="bg-white rounded-3xl border border-rose-100 shadow-card overflow-hidden">
          <div class="relative h-80 sm:h-96">
            <app-avatar [profile]="p" containerCls="w-full h-full" textCls="text-5xl" />
            <div class="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/85 via-black/40 to-transparent"></div>
            <div class="absolute bottom-4 left-4 right-4 text-white flex items-end justify-between gap-3">
              <div>
                <div class="flex items-center gap-1.5">
                  <h1 class="text-2xl font-extrabold">{{ p.full_name }}</h1>
                  @if (p.is_verified) {
                    <app-icon name="verified" cls="w-5 h-5 text-sky-400" />
                  }
                </div>
                <p class="text-xs text-white/90 mt-0.5">
                  {{ age(p.dob) }} yrs · {{ formatHeight(p.height_cm) }} · {{ p.city }}, {{ p.state }}
                </p>
                <p class="text-[11px] text-rose-200 mt-0.5">
                  Profile ID: {{ p.profile_code }} · Managed by {{ p.created_for }}
                </p>
              </div>
              @if (matchScore(); as ms) {
                <span class="rounded-2xl bg-white/95 text-rosebrand-700 px-3 py-1.5 text-center shrink-0">
                  <span class="block text-base font-extrabold leading-none">{{ ms.score }}%</span>
                  <span class="text-[9px] font-bold uppercase tracking-wider">Match</span>
                </span>
              }
            </div>
          </div>

          <!-- Extra Photos Strip -->
          @if (photos().length > 1 && matrimony.canSeePhoto(p)) {
            <div class="flex gap-2 p-3 overflow-x-auto bg-rose-50/40">
              @for (ph of photos(); track ph.id) {
                <img
                  [src]="matrimony.getPhotoUrl(ph.storage_path)"
                  alt="Member photo"
                  class="w-20 h-20 rounded-xl object-cover shrink-0 border border-rose-200"
                />
              }
            </div>
          }

          <!-- Action Bar -->
          <div class="p-4 flex items-center gap-2 flex-wrap border-t border-rose-100">
            @if (isAccepted()) {
              <button
                type="button"
                (click)="openChat(p.user_id)"
                class="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <app-icon name="message" cls="w-4 h-4" />
                Start Chat
              </button>
            } @else if (receivedPending()) {
              <button
                type="button"
                (click)="respond('accepted')"
                class="flex-1 h-11 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                Accept Interest
              </button>
              <button
                type="button"
                (click)="respond('declined')"
                class="h-11 px-4 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold"
              >
                Decline
              </button>
            } @else if (sentPending()) {
              <span class="flex-1 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-semibold flex items-center justify-center">
                Interest Pending Response
              </span>
            } @else {
              <button
                type="button"
                (click)="sendInterest(p.user_id)"
                class="flex-1 h-11 rounded-xl bg-rosebrand-600 hover:bg-rosebrand-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                <app-icon name="heart" cls="w-4 h-4" />
                Send Interest
              </button>
            }

            <button
              type="button"
              (click)="matrimony.toggleShortlist(p.user_id)"
              class="h-11 px-3.5 rounded-xl border border-rose-200 text-rosebrand-700 flex items-center justify-center gap-1 text-xs font-semibold"
            >
              <app-icon
                [name]="matrimony.shortlistedIds().has(p.user_id) ? 'star-filled' : 'star'"
                [cls]="matrimony.shortlistedIds().has(p.user_id) ? 'w-4 h-4 text-gold-500' : 'w-4 h-4'"
              />
              Shortlist
            </button>
          </div>
        </div>

        <!-- Private Contact Box -->
        <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5">
          <h2 class="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
            <app-icon name="phone" cls="w-4 h-4 text-rosebrand-600" />
            Contact Details
          </h2>
          @if (contact(); as c) {
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div class="rounded-2xl bg-emerald-50 border border-emerald-200 p-3">
                <p class="text-emerald-700 font-medium">Mobile / WhatsApp</p>
                <p class="text-base font-extrabold text-emerald-950 mt-0.5">+91 {{ c.phone || 'Not added' }}</p>
              </div>
              <div class="rounded-2xl bg-slate-50 border border-slate-200 p-3">
                <p class="text-slate-500 font-medium">Email</p>
                <p class="text-sm font-bold text-slate-900 mt-0.5 truncate">{{ c.email || 'Not added' }}</p>
              </div>
            </div>
            @if (c.phone) {
              <div class="flex gap-2 mt-3">
                <a
                  [href]="'tel:+91' + c.phone"
                  class="flex-1 h-10 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <app-icon name="phone" cls="w-4 h-4" /> Call Now
                </a>
                <a
                  [href]="waUrl(c.phone, p.full_name)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex-1 h-10 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <app-icon name="whatsapp" cls="w-4 h-4" /> WhatsApp
                </a>
              </div>
            }
          } @else {
            <div class="rounded-2xl bg-rose-50/70 border border-rose-200 p-4 flex items-center gap-3 text-xs text-rosebrand-900">
              <app-icon name="lock" cls="w-5 h-5 text-rosebrand-600 shrink-0" />
              <p>Contact phone &amp; email are strictly locked until both sides accept the interest.</p>
            </div>
          }
        </section>

        <!-- About Me -->
        @if (p.about_me) {
          <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5">
            <h2 class="text-sm font-bold text-slate-900 mb-2">About {{ p.full_name.split(' ')[0] }}</h2>
            <p class="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{{ p.about_me }}</p>
          </section>
        }

        <!-- Compatibility Breakdown -->
        @if (matchScore(); as ms) {
          @if (ms.criteria.length > 0) {
            <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5">
              <h2 class="text-sm font-bold text-slate-900 mb-3">
                Preference Match ({{ ms.matchedCount }}/{{ ms.totalCount }} criteria)
              </h2>
              <div class="flex flex-wrap gap-2">
                @for (cr of ms.criteria; track cr.label) {
                  <span
                    class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
                    [class]="cr.matched ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-500'"
                  >
                    <app-icon [name]="cr.matched ? 'check' : 'x'" cls="w-3 h-3" />
                    {{ cr.label }}
                  </span>
                }
              </div>
            </section>
          }
        }

        <!-- Biodata Sections -->
        <section class="bg-white rounded-3xl border border-rose-100 shadow-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <h3 class="text-sm font-bold text-slate-900 mb-2.5">Community &amp; Background</h3>
            <dl class="space-y-2">
              <div class="flex justify-between"><dt class="text-slate-400">Religion</dt><dd class="font-semibold text-slate-800">{{ p.religion }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Community</dt><dd class="font-semibold text-slate-800">{{ p.community }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Mother Tongue</dt><dd class="font-semibold text-slate-800">{{ p.mother_tongue }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Marital Status</dt><dd class="font-semibold text-slate-800">{{ p.marital_status }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Location</dt><dd class="font-semibold text-slate-800">{{ p.city }}, {{ p.state }}</dd></div>
            </dl>
          </div>
          <div>
            <h3 class="text-sm font-bold text-slate-900 mb-2.5">Career &amp; Lifestyle</h3>
            <dl class="space-y-2">
              <div class="flex justify-between"><dt class="text-slate-400">Education</dt><dd class="font-semibold text-slate-800">{{ p.education || 'Not specified' }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Occupation</dt><dd class="font-semibold text-slate-800">{{ p.occupation || 'Not specified' }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Company</dt><dd class="font-semibold text-slate-800">{{ p.company || 'Not disclosed' }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Income</dt><dd class="font-semibold text-slate-800">{{ formatIncome(p.annual_income_lpa) }}</dd></div>
              <div class="flex justify-between"><dt class="text-slate-400">Diet / Habits</dt><dd class="font-semibold text-slate-800">{{ p.diet || '-' }} · Smoke: {{ p.smoke || 'No' }}</dd></div>
            </dl>
          </div>
          <div class="sm:col-span-2 pt-3 border-t border-slate-100">
            <h3 class="text-sm font-bold text-slate-900 mb-2">Family Details</h3>
            <p class="text-slate-600">
              {{ p.family_type || 'Nuclear' }} family · {{ p.family_values || 'Moderate' }} values · {{ p.family_status || 'Middle Class' }}
              @if (p.father_occupation) { · Father: {{ p.father_occupation }} }
              @if (p.mother_occupation) { · Mother: {{ p.mother_occupation }} }
              @if (p.siblings) { · Siblings: {{ p.siblings }} }
            </p>
          </div>
        </section>

        <!-- Safety Controls -->
        <div class="flex items-center justify-center gap-4 py-2 text-xs">
          <button type="button" (click)="reportOpen.set(true)" class="inline-flex items-center gap-1 text-slate-500 hover:text-amber-700 font-semibold">
            <app-icon name="flag" cls="w-3.5 h-3.5" /> Report Profile
          </button>
          <button type="button" (click)="block(p.user_id)" class="inline-flex items-center gap-1 text-slate-500 hover:text-rose-700 font-semibold">
            <app-icon name="ban" cls="w-3.5 h-3.5" /> Block Member
          </button>
        </div>

        <!-- Report Modal -->
        @if (reportOpen()) {
          <div class="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div class="bg-white w-full max-w-sm rounded-3xl p-6 space-y-3">
              <h3 class="text-base font-bold text-slate-900">Report Profile</h3>
              <select [(ngModel)]="reportReason" class="w-full h-10 rounded-xl border border-slate-300 px-3 text-sm bg-white">
                @for (r of reportReasons; track r) { <option [value]="r">{{ r }}</option> }
              </select>
              <textarea [(ngModel)]="reportDetails" rows="3" placeholder="Brief reason (optional)..." class="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"></textarea>
              <div class="flex gap-2">
                <button type="button" (click)="reportOpen.set(false)" class="flex-1 h-10 rounded-xl border border-slate-300 text-xs font-semibold">Cancel</button>
                <button type="button" (click)="submitReport(p.user_id)" class="flex-1 h-10 rounded-xl bg-rose-600 text-white text-xs font-semibold">Submit Report</button>
              </div>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class ProfileDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly matrimony = inject(MatrimonyService);
  private readonly chat = inject(ChatService);

  readonly age = calculateAge;
  readonly formatHeight = formatHeight;
  readonly formatIncome = formatIncome;
  readonly reportReasons = REPORT_REASONS;

  readonly loading = signal(true);
  readonly profile = signal<Profile | null>(null);
  readonly photos = signal<ProfilePhoto[]>([]);
  readonly contact = signal<ProfileContact | null>(null);
  readonly matchScore = signal<MatchScoreResult | null>(null);
  readonly reportOpen = signal(false);
  reportReason: ReportReason = 'Fake Profile';
  reportDetails = '';

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      return;
    }
    await this.matrimony.loadAll();
    const p = await this.matrimony.fetchProfileById(id);
    this.profile.set(p);
    if (p) {
      this.matchScore.set(this.matrimony.getMatchScore(p));
      const [ph, c] = await Promise.all([
        this.matrimony.fetchPhotosForUser(p.user_id),
        this.matrimony.fetchContactIfAuthorized(p.user_id),
      ]);
      this.photos.set(ph);
      this.contact.set(c);
    }
    this.loading.set(false);
  }

  private interest() {
    const p = this.profile();
    return p ? this.matrimony.getInterestWith(p.user_id) : null;
  }

  isAccepted(): boolean {
    return this.interest()?.status === 'accepted';
  }
  receivedPending(): boolean {
    const i = this.interest();
    return !!i && i.status === 'pending' && i.receiver_id === this.auth.userId();
  }
  sentPending(): boolean {
    const i = this.interest();
    return !!i && i.status === 'pending' && i.sender_id === this.auth.userId();
  }

  async sendInterest(userId: string): Promise<void> {
    await this.matrimony.sendInterest(userId);
  }

  async respond(action: 'accepted' | 'declined'): Promise<void> {
    const i = this.interest();
    if (!i) return;
    const ok = await this.matrimony.respondInterest(i.id, action);
    if (ok && action === 'accepted' && this.profile()) {
      const c = await this.matrimony.fetchContactIfAuthorized(this.profile()!.user_id);
      this.contact.set(c);
    }
  }

  async openChat(otherUserId: string): Promise<void> {
    const conv = await this.chat.openConversationWith(otherUserId);
    if (conv) {
      await this.router.navigate(['/messages', conv.id]);
    }
  }

  waUrl(phone: string, name: string): string {
    return buildWhatsAppConnectUrl(phone, name, this.auth.myProfile()?.full_name ?? '');
  }

  async submitReport(userId: string): Promise<void> {
    const ok = await this.matrimony.reportUser(userId, this.reportReason, this.reportDetails);
    if (ok) {
      this.reportOpen.set(false);
      this.reportDetails = '';
    }
  }

  async block(userId: string): Promise<void> {
    const ok = await this.matrimony.blockUser(userId);
    if (ok) await this.router.navigate(['/discover']);
  }

  goBack(): void {
    this.router.navigate(['/discover']);
  }
}
