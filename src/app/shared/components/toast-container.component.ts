import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[100] flex flex-col gap-2 pointer-events-none">
      @for (t of toastService.toasts(); track t.id) {
        <div
          class="pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5 shadow-lg border backdrop-blur-sm"
          [class]="getCls(t.type)"
        >
          <app-icon
            [name]="t.type === 'success' ? 'check-circle' : t.type === 'error' ? 'alert' : 'sparkles'"
            cls="w-5 h-5 shrink-0 mt-0.5"
          />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold leading-tight">{{ t.title }}</p>
            @if (t.message) {
              <p class="text-xs mt-0.5 opacity-90">{{ t.message }}</p>
            }
          </div>
          <button
            type="button"
            (click)="toastService.dismiss(t.id)"
            class="p-1 -mr-1 -mt-1 opacity-60 hover:opacity-100"
            aria-label="Close"
          >
            <app-icon name="x" cls="w-4 h-4" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
  getCls(type: 'success' | 'error' | 'warning' | 'info'): string {
    switch (type) {
      case 'success':
        return 'bg-emerald-50/95 border-emerald-200 text-emerald-950';
      case 'error':
        return 'bg-rose-50/95 border-rose-200 text-rose-950';
      case 'warning':
        return 'bg-amber-50/95 border-amber-200 text-amber-950';
      default:
        return 'bg-white/95 border-rosebrand-200 text-rosebrand-950';
    }
  }
}
