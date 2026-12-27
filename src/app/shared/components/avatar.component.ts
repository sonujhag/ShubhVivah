import { Component, Input, inject } from '@angular/core';
import { Profile } from '../../core/models/matrimony.models';
import { MatrimonyService } from '../../core/services/matrimony.service';
import { getInitials } from '../../core/utils/date.utils';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-avatar',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div
      class="relative overflow-hidden bg-gradient-to-br from-rosebrand-100 via-rose-50 to-amber-100 flex items-center justify-center shrink-0"
      [class]="containerCls"
    >
      @if (photoUrl && visible) {
        <img
          [src]="photoUrl"
          [alt]="profile?.full_name || 'Member'"
          class="w-full h-full object-cover"
          loading="lazy"
        />
      } @else if (photoUrl && !visible) {
        <div class="w-full h-full flex flex-col items-center justify-center bg-rosebrand-950/80 text-white p-2 text-center">
          <app-icon name="lock" cls="w-5 h-5 text-gold-400 mb-1" />
          <span class="text-[10px] font-medium leading-tight">Visible on Match</span>
        </div>
      } @else {
        <span [class]="textCls" class="font-bold text-rosebrand-700 select-none">
          {{ initials }}
        </span>
      }
    </div>
  `,
})
export class AvatarComponent {
  private readonly matrimony = inject(MatrimonyService);
  @Input() profile: Profile | null | undefined;
  @Input() containerCls = 'w-12 h-12 rounded-full';
  @Input() textCls = 'text-sm';

  get photoUrl(): string | null {
    return this.profile ? this.matrimony.getPhotoUrl(this.profile.primary_photo_path) : null;
  }

  get visible(): boolean {
    return this.profile ? this.matrimony.canSeePhoto(this.profile) : false;
  }

  get initials(): string {
    return getInitials(this.profile?.full_name ?? 'SV');
  }
}
