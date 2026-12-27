import { Injectable, inject, signal } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { ChatMessage, Conversation } from '../models/matrimony.models';
import { parseAppError } from '../utils/error.utils';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly conversations = signal<Conversation[]>([]);
  readonly activeMessages = signal<ChatMessage[]>([]);
  readonly loading = signal<boolean>(false);

  private activeChannel: RealtimeChannel | null = null;

  async loadConversations(): Promise<void> {
    const uid = this.auth.userId();
    if (!uid || !this.supabase.isConfigured) return;

    this.loading.set(true);
    try {
      const { data, error } = await this.supabase.client
        .from('conversations')
        .select('*')
        .or(`user_a.eq.${uid},user_b.eq.${uid}`)
        .order('last_message_at', { ascending: false });
      if (error) throw error;
      this.conversations.set((data ?? []) as Conversation[]);
    } catch (err) {
      const parsed = parseAppError(err, 'loading chats');
      this.toast.error(parsed.title, parsed.message);
    } finally {
      this.loading.set(false);
    }
  }

  async openConversationWith(otherUserId: string): Promise<Conversation | null> {
    try {
      const { data, error } = await this.supabase.client.rpc('get_or_create_conversation', {
        p_other_user_id: otherUserId,
      });
      if (error) throw error;
      const conv = data as Conversation;
      this.conversations.update((list) => {
        const exists = list.some((c) => c.id === conv.id);
        return exists ? list : [conv, ...list];
      });
      return conv;
    } catch (err) {
      const parsed = parseAppError(err, 'opening chat');
      this.toast.error(parsed.title, parsed.message);
      return null;
    }
  }

  async loadMessages(conversationId: string): Promise<void> {
    this.unsubscribe();
    this.activeMessages.set([]);

    try {
      const { data, error } = await this.supabase.client
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(200);
      if (error) throw error;
      this.activeMessages.set((data ?? []) as ChatMessage[]);

      // Mark incoming messages as read
      const uid = this.auth.userId();
      if (uid) {
        this.supabase.client
          .from('messages')
          .update({ is_read: true })
          .eq('conversation_id', conversationId)
          .neq('sender_id', uid)
          .eq('is_read', false)
          .then(() => {});
      }

      // Subscribe to real-time inserts
      this.activeChannel = this.supabase.client
        .channel(`conv-${conversationId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            const incoming = payload.new as ChatMessage;
            this.activeMessages.update((list) =>
              list.some((m) => m.id === incoming.id) ? list : [...list, incoming]
            );
            this.conversations.update((list) =>
              list
                .map((c) =>
                  c.id === conversationId
                    ? {
                        ...c,
                        last_message_preview: incoming.body.slice(0, 80),
                        last_message_at: incoming.created_at,
                      }
                    : c
                )
                .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at))
            );
          }
        )
        .subscribe();
    } catch (err) {
      const parsed = parseAppError(err, 'loading messages');
      this.toast.error(parsed.title, parsed.message);
    }
  }

  async sendMessage(conversationId: string, body: string): Promise<boolean> {
    const uid = this.auth.userId();
    const text = body.trim();
    if (!uid || !text) return false;

    try {
      const { data, error } = await this.supabase.client
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: uid,
          body: text,
        })
        .select()
        .single();
      if (error) throw error;
      const saved = data as ChatMessage;
      this.activeMessages.update((list) =>
        list.some((m) => m.id === saved.id) ? list : [...list, saved]
      );
      return true;
    } catch (err) {
      const parsed = parseAppError(err, 'sending message');
      this.toast.error(parsed.title, parsed.message);
      return false;
    }
  }

  unsubscribe(): void {
    if (this.activeChannel) {
      this.supabase.client.removeChannel(this.activeChannel);
      this.activeChannel = null;
    }
  }

  getOtherUserId(conv: Conversation): string {
    return conv.user_a === this.auth.userId() ? conv.user_b : conv.user_a;
  }
}
