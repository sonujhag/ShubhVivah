/**
 * Calculates whole years age from YYYY-MM-DD DOB string safely in local timezone.
 */
export function calculateAge(dobISO: string, refDate = new Date()): number {
  if (!dobISO) return 0;
  const [y, m, d] = dobISO.split('T')[0].split('-').map(Number);
  if (!y || !m || !d) return 0;
  let age = refDate.getFullYear() - y;
  const monthDiff = refDate.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && refDate.getDate() < d)) {
    age--;
  }
  return Math.max(age, 0);
}

export function getInitials(name: string): string {
  return (name || 'SV')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function formatTimeAgo(iso: string): string {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function formatMessageTime(iso: string): string {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function sanitizePhone10(input: string): string {
  return (input ?? '').replace(/\D/g, '').slice(0, 10);
}

export function buildWhatsAppConnectUrl(phone: string, recipientName: string, myName: string): string {
  const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
  const text = `Namaste ${recipientName}, we matched on ShubhVivah! I am ${myName}. Would love to connect and take things forward.`;
  return `https://wa.me/91${digits}?text=${encodeURIComponent(text)}`;
}
