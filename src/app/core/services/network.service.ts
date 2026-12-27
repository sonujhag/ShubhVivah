import { Injectable, inject, signal } from '@angular/core';
import { ToastService } from './toast.service';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly toast = inject(ToastService);
  readonly isOnline = signal<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline.set(true);
        this.toast.success('Back online', 'Connection restored.');
      });
      window.addEventListener('offline', () => {
        this.isOnline.set(false);
        this.toast.warning('You are offline', 'Reconnect to load matches or send messages.');
      });
    }
  }
}
