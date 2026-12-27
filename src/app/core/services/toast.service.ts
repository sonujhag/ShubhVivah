import { Injectable, signal } from '@angular/core';
import { ToastMessage } from '../models/matrimony.models';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<ToastMessage[]>([]);

  show(type: ToastMessage['type'], title: string, message?: string, durationMs?: number): void {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.toasts.update((list) => [...list.slice(-3), { id, type, title, message }]);
    setTimeout(() => this.dismiss(id), durationMs ?? (type === 'error' ? 5500 : 3800));
  }

  success(title: string, message?: string): void {
    this.show('success', title, message);
  }
  error(title: string, message?: string): void {
    this.show('error', title, message);
  }
  warning(title: string, message?: string): void {
    this.show('warning', title, message);
  }
  info(title: string, message?: string): void {
    this.show('info', title, message);
  }
  dismiss(id: string): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
