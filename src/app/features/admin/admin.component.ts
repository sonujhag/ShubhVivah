import { Component, OnInit, inject, signal } from '@angular/core';
import { ReportRecord } from '../../core/models/matrimony.models';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { calculateAge, formatTimeAgo } from '../../core/utils/date.utils';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [AvatarComponent, IconComponent],
  template: `
    <div class="space-y-5">
      <div>
        <h1 class="text-xl font-extrabold text-slate-900 flex items-center gap-2">
          <app-icon name="shield" cls="w-5 h-5 text-gold-600" />
          Admin Moderation Panel
        </h1>
        <p class="text-xs text-slate-500 mt-0.5">Verify genuine profiles, handle safety reports &amp; suspend fake accounts</p>
      </div>

      <!-- Member Verification Table -->
      <section class="bg-white rounded-3xl border border-rose-100 shadow-card overflow-hidden">
        <div class="px-4 py-3 border-b border-rose-100">
          <h2 class="text-sm font-bold text-slate-900">Members ({{ matrimony.allProfiles().length }})</h2>
        </div>
        <div class="divide-y divide-rose-50">
          @for (p of matrimony.allProfiles(); track p.user_id) {
            <div class="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <app-avatar [profile]="p" containerCls="w-11 h-11 rounded-xl" />
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <p class="text-sm font-bold text-slate-900 truncate">{{ p.full_name }}</p>
                    @if (p.is_verified) {
                      <app-icon name="verified" cls="w-4 h-4 text-sky-500 shrink-0" />
                    }
                    @if (p.is_suspended) {
                      <span class="rounded bg-rose-100 text-rose-700 px-1.5 py-0.5 text-[10px] font-bold">Suspended</span>
                    }
                  </div>
                  <p class="text-[11px] text-slate-500">
                    {{ p.profile_code }} · {{ age(p.dob) }} yrs · {{ p.city }}, {{ p.state }}
                  </p>
                </div>
              </div>

              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  (click)="matrimony.adminUpdateProfileFlag(p.user_id, { is_verified: !p.is_verified })"
                  class="h-8 px-3 rounded-lg text-[11px] font-semibold"
                  [class]="p.is_verified ? 'bg-slate-100 text-slate-600' : 'bg-sky-600 text-white'"
                >
                  {{ p.is_verified ? 'Remove Tick' : 'Verify ✓' }}
                </button>
                <button
                  type="button"
                  (click)="matrimony.adminUpdateProfileFlag(p.user_id, { is_suspended: !p.is_suspended })"
                  class="h-8 px-3 rounded-lg text-[11px] font-semibold"
                  [class]="p.is_suspended ? 'bg-emerald-600 text-white' : 'bg-rose-50 text-rose-700'"
                >
                  {{ p.is_suspended ? 'Restore' : 'Suspend' }}
                </button>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Safety Reports -->
      <section class="bg-white rounded-3xl border border-rose-100 shadow-card overflow-hidden">
        <div class="px-4 py-3 border-b border-rose-100">
          <h2 class="text-sm font-bold text-slate-900">Safety Reports ({{ reports().length }})</h2>
        </div>
        @if (reports().length === 0) {
          <p class="p-6 text-center text-xs text-slate-500">No reports filed.</p>
        } @else {
          <div class="divide-y divide-rose-50">
            @for (r of reports(); track r.id) {
              <div class="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <p class="font-bold text-slate-900">{{ r.reason }} <span class="text-slate-400 font-normal">· {{ formatTimeAgo(r.created_at) }}</span></p>
                  <p class="text-slate-600 mt-0.5">{{ r.details || 'No details provided.' }}</p>
                  <p class="text-[10px] text-slate-400 mt-0.5">Status: {{ r.status }} · Target: {{ r.reported_id.slice(0, 8) }}</p>
                </div>
                <div class="flex gap-1.5 shrink-0">
                  <button type="button" (click)="setStatus(r.id, 'dismissed')" class="px-2.5 py-1 rounded-lg border border-slate-300 font-semibold">Dismiss</button>
                  <button type="button" (click)="setStatus(r.id, 'action_taken')" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-semibold">Action Taken</button>
                </div>
              </div>
            }
          </div>
        }
      </section>
    </div>
  `,
})
export class AdminComponent implements OnInit {
  readonly matrimony = inject(MatrimonyService);
  readonly reports = signal<ReportRecord[]>([]);
  readonly age = calculateAge;
  readonly formatTimeAgo = formatTimeAgo;

  async ngOnInit(): Promise<void> {
    await this.matrimony.loadAll(true);
    try {
      this.reports.set(await this.matrimony.adminFetchReports());
    } catch {
      this.reports.set([]);
    }
  }

  async setStatus(id: string, status: ReportRecord['status']): Promise<void> {
    const ok = await this.matrimony.adminUpdateReportStatus(id, status);
    if (ok) {
      this.reports.update((list) => list.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  }
}
