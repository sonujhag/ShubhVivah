import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Interest, Profile } from '../../core/models/matrimony.models';
import { AuthService } from '../../core/services/auth.service';
import { ChatService } from '../../core/services/chat.service';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { calculateAge, formatTimeAgo } from '../../core/utils/date.utils';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';

type InterestTab = 'received' | 'accepted' | 'sent' | 'shortlisted';

@Component({
  selector: 'app-interests',
  standalone: true,
  imports: [RouterLink, AvatarComponent, IconComponent],
  template: `
    <div class="space-y-4">
      <div>
        <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Interests &amp; Matches</h1>
        <p class="text-xs text-slate-500 mt-0.5">Accept an interest to unlock chat &amp; contact details</p>
      </div>

      <div class="flex items-center gap-2 overflow-x-auto pb-1">
        @for (t of tabs; track t.id) {
          <button
            type="button"
            (click)="activeTab.set(t.id)"
            class="rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0"
            [class]="activeTab() === t.id ? 'bg-rosebrand-600 text-white' : 'bg-white border border-rose-100 text-slate-600'"
          >
            {{ t.label }} ({{ count(t.id) }})
          </button>
        }
      </div>

      @if (activeTab() === 'shortlisted') {
        @if (shortlistedProfiles().length === 0) {
          <div class="bg-white rounded-3xl border border-rose-100 p-8 text-center text-xs text-slate-500">
            No shortlisted profiles yet. Tap the star icon on any match!
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            @for (p of shortlistedProfiles(); track p.user_id) {
              <div class="bg-white rounded-2xl border border-rose-100 shadow-card p-3.5 flex items-center justify-between gap-3">
                <a [routerLink]="['/profile', p.user_id]" class="flex items-center gap-3 min-w-0">
                  <app-avatar [profile]="p" containerCls="w-14 h-14 rounded-2xl" />
                  <div class="min-w-0">
                    <p class="text-sm font-bold text-slate-900 truncate">{{ p.full_name }}</p>
                    <p class="text-xs text-slate-500">{{ age(p.dob) }} yrs · {{ p.city }}, {{ p.state }}</p>
                  </div>
                </a>
                <a [routerLink]="['/profile', p.user_id]" class="rounded-xl bg-rose-50 text-rosebrand-700 px-3 py-1.5 text-xs font-semibold shrink-0">
                  View
                </a>
              </div>
            }
          </div>
        }
      } @else {
        @if (activeInterests().length === 0) {
          <div class="bg-white rounded-3xl border border-rose-100 p-8 text-center text-xs text-slate-500">
            Nothing here yet. Explore matches and send your first interest!
          </div>
        } @else {
          <div class="space-y-3">
            @for (item of activeInterests(); track item.id) {
              @let other = otherProfile(item);
              @if (other) {
                <div class="bg-white rounded-2xl border border-rose-100 shadow-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <a [routerLink]="['/profile', other.user_id]" class="flex items-center gap-3 min-w-0">
                    <app-avatar [profile]="other" containerCls="w-14 h-14 rounded-2xl" />
                    <div class="min-w-0">
                      <p class="text-sm font-bold text-slate-900 truncate">{{ other.full_name }}</p>
                      <p class="text-xs text-slate-500">{{ age(other.dob) }} yrs · {{ other.community }} · {{ other.city }}</p>
                      <p class="text-[11px] text-slate-400 mt-0.5">{{ formatTimeAgo(item.created_at) }} · Status: <strong class="capitalize">{{ item.status }}</strong></p>
                    </div>
                  </a>

                  <div class="flex items-center gap-2 shrink-0">
                    @if (activeTab() === 'received') {
                      <button
                        type="button"
                        (click)="respond(item.id, 'declined')"
                        class="h-9 px-3.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        (click)="respond(item.id, 'accepted')"
                        class="h-9 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Accept
                      </button>
                    } @else if (activeTab() === 'accepted') {
                      <button
                        type="button"
                        (click)="startChat(other.user_id)"
                        class="h-9 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <app-icon name="message" cls="w-4 h-4" />
                        Chat
                      </button>
                    } @else if (item.status === 'pending') {
                      <button
                        type="button"
                        (click)="matrimony.cancelInterest(item.id)"
                        class="h-9 px-3.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    }
                  </div>
                </div>
              }
            }
          </div>
        }
      }
    </div>
  `,
})
export class InterestsComponent {
  readonly auth = inject(AuthService);
  readonly matrimony = inject(MatrimonyService);
  private readonly chat = inject(ChatService);
  private readonly router = inject(Router);

  readonly age = calculateAge;
  readonly formatTimeAgo = formatTimeAgo;
  readonly activeTab = signal<InterestTab>('received');

  readonly tabs: { id: InterestTab; label: string }[] = [
    { id: 'received', label: 'Received' },
    { id: 'accepted', label: 'Matches' },
    { id: 'sent', label: 'Sent' },
    { id: 'shortlisted', label: 'Shortlisted' },
  ];

  readonly shortlistedProfiles = computed<Profile[]>(() => {
    const ids = this.matrimony.shortlistedIds();
    return this.matrimony.allProfiles().filter((p) => ids.has(p.user_id));
  });

  readonly activeInterests = computed<Interest[]>(() => {
    switch (this.activeTab()) {
      case 'received':
        return this.matrimony.receivedPendingInterests();
      case 'accepted':
        return this.matrimony.acceptedMatches();
      case 'sent':
        return this.matrimony.sentInterests();
      default:
        return [];
    }
  });

  count(tab: InterestTab): number {
    switch (tab) {
      case 'received':
        return this.matrimony.receivedPendingInterests().length;
      case 'accepted':
        return this.matrimony.acceptedMatches().length;
      case 'sent':
        return this.matrimony.sentInterests().length;
      case 'shortlisted':
        return this.shortlistedProfiles().length;
    }
  }

  otherProfile(item: Interest): Profile | undefined {
    const otherId = item.sender_id === this.auth.userId() ? item.receiver_id : item.sender_id;
    return this.matrimony.profileMap().get(otherId);
  }

  async respond(id: string, action: 'accepted' | 'declined'): Promise<void> {
    await this.matrimony.respondInterest(id, action);
  }

  async startChat(otherUserId: string): Promise<void> {
    const conv = await this.chat.openConversationWith(otherUserId);
    if (conv) await this.router.navigate(['/messages', conv.id]);
  }
}
