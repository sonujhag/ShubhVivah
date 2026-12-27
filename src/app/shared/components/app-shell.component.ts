import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { NetworkService } from '../../core/services/network.service';
import { AvatarComponent } from './avatar.component';
import { IconComponent, SvIconName } from './icon.component';

interface NavTab {
  label: string;
  path: string;
  icon: SvIconName;
  badge?: () => number;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, AvatarComponent],
  template: `
    <div class="min-h-screen bg-[#fffbfb] text-slate-900 flex flex-col lg:flex-row">
      <!-- Desktop Sidebar -->
      <aside class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-gradient-to-b from-rosebrand-950 via-[#5a0b24] to-rosebrand-950 text-white z-30">
        <div class="flex items-center gap-3 px-6 h-16 border-b border-white/10">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-rosebrand-500 to-gold-500 flex items-center justify-center shadow">
            <app-icon name="heart-filled" cls="w-5 h-5 text-white" />
          </div>
          <div class="min-w-0">
            <p class="font-extrabold text-base tracking-tight leading-none">ShubhVivah</p>
            <p class="text-[10px] text-rose-200/80 mt-0.5">All-India Matrimony</p>
          </div>
        </div>

        <nav class="flex-1 px-3 py-4 space-y-1">
          @for (tab of navTabs; track tab.path) {
            <a
              [routerLink]="tab.path"
              routerLinkActive="bg-rosebrand-600 text-white shadow-sm"
              class="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-100/85 hover:text-white hover:bg-white/10 transition-colors"
            >
              <span class="flex items-center gap-3">
                <app-icon [name]="tab.icon" cls="w-5 h-5" />
                {{ tab.label }}
              </span>
              @if (tab.badge && tab.badge() > 0) {
                <span class="rounded-full bg-gold-400 text-rosebrand-950 px-2 py-0.5 text-[10px] font-bold">
                  {{ tab.badge() }}
                </span>
              }
            </a>
          }
          @if (auth.isAdmin()) {
            <a
              routerLink="/admin"
              routerLinkActive="bg-gold-500 text-rosebrand-950"
              class="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gold-400 hover:bg-white/10 transition-colors mt-3"
            >
              <app-icon name="shield" cls="w-5 h-5" />
              Admin Panel
            </a>
          }
        </nav>

        <div class="p-4 border-t border-white/10">
          <div class="flex items-center gap-3 mb-3">
            <app-avatar [profile]="auth.myProfile()" containerCls="w-10 h-10 rounded-full ring-2 ring-gold-400/60" />
            <div class="min-w-0">
              <p class="text-xs font-bold text-white truncate">{{ auth.myProfile()?.full_name || 'Member' }}</p>
              <p class="text-[10px] text-rose-200/70 truncate">{{ auth.myProfile()?.profile_code }}</p>
            </div>
          </div>
          <button
            type="button"
            (click)="signOut()"
            class="w-full flex items-center justify-center gap-2 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors"
          >
            <app-icon name="logout" cls="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <!-- Main Column -->
      <div class="flex-1 lg:pl-64 flex flex-col min-h-screen">
        <!-- Mobile / Top Header -->
        <header class="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-rose-100">
          <div class="flex items-center justify-between h-14 px-4 sm:px-6 max-w-6xl mx-auto w-full">
            <a routerLink="/discover" class="flex items-center gap-2 min-w-0">
              <div class="lg:hidden w-8 h-8 rounded-xl bg-gradient-to-br from-rosebrand-600 to-gold-500 flex items-center justify-center shrink-0">
                <app-icon name="heart-filled" cls="w-4 h-4 text-white" />
              </div>
              <span class="font-extrabold text-base text-rosebrand-950 tracking-tight truncate">ShubhVivah</span>
            </a>

            <div class="flex items-center gap-2">
              @if (!network.isOnline()) {
                <span class="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 text-[11px] font-semibold">
                  <app-icon name="wifi-off" cls="w-3.5 h-3.5" />
                  Offline
                </span>
              }
              @if (auth.isAdmin()) {
                <a
                  routerLink="/admin"
                  class="lg:hidden inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1 text-[11px] font-semibold"
                >
                  <app-icon name="shield" cls="w-3.5 h-3.5" />
                  Admin
                </a>
              }
              <button
                type="button"
                (click)="signOut()"
                class="lg:hidden p-2 rounded-xl text-slate-500 hover:text-rosebrand-600 hover:bg-rose-50"
                aria-label="Sign out"
              >
                <app-icon name="logout" cls="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main class="flex-1 px-4 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8 max-w-6xl mx-auto w-full">
          <router-outlet />
        </main>
      </div>

      <!-- Mobile Bottom Navigation -->
      <nav
        class="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-rose-100 shadow-nav pb-[env(safe-area-inset-bottom)]"
        aria-label="Primary navigation"
      >
        <div class="grid grid-cols-4 h-16 max-w-lg mx-auto">
          @for (tab of navTabs; track tab.path) {
            <a
              [routerLink]="tab.path"
              routerLinkActive="text-rosebrand-600"
              class="relative flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-rosebrand-600 transition-colors"
            >
              <app-icon [name]="tab.icon" cls="w-5 h-5" />
              <span class="text-[10px] font-semibold">{{ tab.label }}</span>
              @if (tab.badge && tab.badge() > 0) {
                <span class="absolute top-2 right-1/4 min-w-[16px] h-4 rounded-full bg-rosebrand-600 text-white text-[9px] font-bold flex items-center justify-center px-1">
                  {{ tab.badge() }}
                </span>
              }
            </a>
          }
        </div>
      </nav>
    </div>
  `,
})
export class AppShellComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly matrimony = inject(MatrimonyService);
  readonly network = inject(NetworkService);

  readonly navTabs: NavTab[] = [
    { label: 'Matches', path: '/discover', icon: 'sparkles' },
    {
      label: 'Interests',
      path: '/interests',
      icon: 'heart',
      badge: () => this.matrimony.receivedPendingInterests().length,
    },
    { label: 'Messages', path: '/messages', icon: 'message' },
    { label: 'Profile', path: '/my-profile', icon: 'user' },
  ];

  ngOnInit(): void {
    this.matrimony.loadAll();
  }

  async signOut(): Promise<void> {
    this.matrimony.clear();
    await this.auth.signOut();
  }
}
