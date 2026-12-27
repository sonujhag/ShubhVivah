import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Conversation, Profile } from '../../core/models/matrimony.models';
import { AuthService } from '../../core/services/auth.service';
import { ChatService } from '../../core/services/chat.service';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { formatMessageTime, formatTimeAgo } from '../../core/utils/date.utils';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { IconComponent } from '../../shared/components/icon.component';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [FormsModule, RouterLink, AvatarComponent, IconComponent],
  template: `
    <div class="bg-white rounded-3xl border border-rose-100 shadow-card overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[70vh]">
      <!-- Conversation List -->
      <aside
        class="md:col-span-4 border-r border-rose-100 flex flex-col"
        [class.hidden]="!!activeConvId()"
        [class.md:flex]="true"
      >
        <div class="px-4 py-3.5 border-b border-rose-100">
          <h1 class="text-base font-extrabold text-slate-900">Messages</h1>
          <p class="text-[11px] text-slate-500">Mutually accepted matches only</p>
        </div>

        @if (chat.conversations().length === 0) {
          <div class="p-6 text-center text-xs text-slate-500 flex-1 flex flex-col items-center justify-center">
            <app-icon name="message" cls="w-8 h-8 text-rose-200 mb-2" />
            <p class="font-semibold text-slate-700">No conversations yet</p>
            <p class="mt-1">Accept an interest to start chatting in real time!</p>
            <a routerLink="/discover" class="mt-3 rounded-xl bg-rosebrand-600 text-white px-4 py-2 font-semibold">
              Find Matches
            </a>
          </div>
        } @else {
          <div class="divide-y divide-rose-50 overflow-y-auto flex-1">
            @for (conv of chat.conversations(); track conv.id) {
              @let other = getOtherProfile(conv);
              <button
                type="button"
                (click)="selectConversation(conv)"
                class="w-full p-3.5 flex items-center gap-3 text-left hover:bg-rose-50/60 transition-colors"
                [class.bg-rose-50]="activeConvId() === conv.id"
              >
                <app-avatar [profile]="other" containerCls="w-11 h-11 rounded-full" />
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-sm font-bold text-slate-900 truncate">{{ other?.full_name || 'Match' }}</p>
                    <span class="text-[10px] text-slate-400 shrink-0">{{ formatTimeAgo(conv.last_message_at) }}</span>
                  </div>
                  <p class="text-xs text-slate-500 truncate mt-0.5">
                    {{ conv.last_message_preview || 'Say Namaste!' }}
                  </p>
                </div>
              </button>
            }
          </div>
        }
      </aside>

      <!-- Active Chat Pane -->
      <section
        class="md:col-span-8 flex flex-col"
        [class.hidden]="!activeConvId()"
        [class.md:flex]="true"
      >
        @if (!activeConvId()) {
          <div class="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-slate-400">
            <app-icon name="heart" cls="w-10 h-10 text-rose-200 mb-2" />
            <p class="font-semibold text-slate-600">Select a conversation</p>
            <p class="mt-0.5">Real-time chat powered by Supabase Realtime</p>
          </div>
        } @else {
          @let activeOther = getActiveOtherProfile();
          <!-- Chat Header -->
          <div class="px-4 py-3 border-b border-rose-100 flex items-center gap-3 bg-white">
            <button
              type="button"
              (click)="closeConversation()"
              class="md:hidden p-1.5 rounded-xl text-slate-500 hover:bg-rose-50"
              aria-label="Back to chats"
            >
              <app-icon name="arrow-left" cls="w-5 h-5" />
            </button>
            <app-avatar [profile]="activeOther" containerCls="w-10 h-10 rounded-full" />
            <div class="min-w-0 flex-1">
              <p class="text-sm font-bold text-slate-900 truncate">{{ activeOther?.full_name || 'Match' }}</p>
              <p class="text-[11px] text-emerald-600 font-medium">Mutual Match</p>
            </div>
            @if (activeOther) {
              <a
                [routerLink]="['/profile', activeOther.user_id]"
                class="text-xs font-semibold text-rosebrand-600 hover:underline shrink-0"
              >
                Profile
              </a>
            }
          </div>

          <!-- Messages List -->
          <div #scrollContainer class="flex-1 overflow-y-auto p-4 space-y-2.5 bg-rose-50/25 max-h-[55vh] md:max-h-[58vh]">
            @if (chat.activeMessages().length === 0) {
              <p class="text-center text-xs text-slate-400 py-10">
                Start the conversation with a warm Namaste!
              </p>
            } @else {
              @for (msg of chat.activeMessages(); track msg.id) {
                <div
                  class="flex"
                  [class.justify-end]="msg.sender_id === auth.userId()"
                  [class.justify-start]="msg.sender_id !== auth.userId()"
                >
                  <div
                    class="max-w-[80%] rounded-2xl px-3.5 py-2 shadow-sm text-sm"
                    [class]="msg.sender_id === auth.userId()
                      ? 'bg-rosebrand-600 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-rose-100 rounded-bl-sm'"
                  >
                    <p class="leading-snug whitespace-pre-wrap break-words">{{ msg.body }}</p>
                    <p
                      class="text-[9px] mt-1 text-right"
                      [class]="msg.sender_id === auth.userId() ? 'text-rose-100' : 'text-slate-400'"
                    >
                      {{ formatMessageTime(msg.created_at) }}
                    </p>
                  </div>
                </div>
              }
            }
          </div>

          <!-- Composer -->
          <form (ngSubmit)="send()" class="p-3 border-t border-rose-100 bg-white flex items-center gap-2">
            <input
              type="text"
              [(ngModel)]="draft"
              name="draft"
              placeholder="Write a respectful message..."
              autocomplete="off"
              maxlength="2000"
              class="flex-1 h-11 rounded-2xl border border-rose-200 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-rosebrand-400"
            />
            <button
              type="submit"
              [disabled]="!draft.trim() || sending()"
              class="w-11 h-11 rounded-2xl bg-rosebrand-600 hover:bg-rosebrand-700 text-white flex items-center justify-center shrink-0 disabled:opacity-50"
              aria-label="Send message"
            >
              <app-icon name="send" cls="w-4 h-4" />
            </button>
          </form>
        }
      </section>
    </div>
  `,
})
export class MessagesComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  readonly matrimony = inject(MatrimonyService);
  readonly chat = inject(ChatService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  @ViewChild('scrollContainer') private scrollContainer?: ElementRef<HTMLDivElement>;

  readonly activeConvId = signal<string | null>(null);
  readonly sending = signal(false);
  draft = '';

  readonly formatTimeAgo = formatTimeAgo;
  readonly formatMessageTime = formatMessageTime;

  async ngOnInit(): Promise<void> {
    await this.matrimony.loadAll();
    await this.chat.loadConversations();

    this.route.paramMap.subscribe(async (params) => {
      const convId = params.get('conversationId');
      this.activeConvId.set(convId);
      if (convId) {
        await this.chat.loadMessages(convId);
        this.scrollToBottom();
      } else {
        this.chat.unsubscribe();
      }
    });
  }

  ngOnDestroy(): void {
    this.chat.unsubscribe();
  }

  getOtherProfile(conv: Conversation): Profile | undefined {
    return this.matrimony.profileMap().get(this.chat.getOtherUserId(conv));
  }

  getActiveOtherProfile(): Profile | undefined {
    const conv = this.chat.conversations().find((c) => c.id === this.activeConvId());
    return conv ? this.getOtherProfile(conv) : undefined;
  }

  async selectConversation(conv: Conversation): Promise<void> {
    await this.router.navigate(['/messages', conv.id]);
  }

  async closeConversation(): Promise<void> {
    await this.router.navigate(['/messages']);
  }

  async send(): Promise<void> {
    const cid = this.activeConvId();
    const text = this.draft.trim();
    if (!cid || !text) return;

    this.sending.set(true);
    const ok = await this.chat.sendMessage(cid, text);
    this.sending.set(false);
    if (ok) {
      this.draft = '';
      this.scrollToBottom();
    }
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.scrollContainer?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 60);
  }
}
