import type { AppointmentItem } from '@/domain/entities/booking';
import { AppointmentStatus } from '@/types/booking';

export type AppointmentFilterTab = 'upcoming' | 'past' | 'cancelled';

export interface PartitionedAppointments {
  upcoming: AppointmentItem[];
  past: AppointmentItem[];
  cancelled: AppointmentItem[];
}

export function canCancelAppointment(item: AppointmentItem, nowMs = Date.now()): boolean {
  const isActiveStatus =
    item.status === AppointmentStatus.Pending || item.status === AppointmentStatus.Confirmed;
  return isActiveStatus && new Date(item.startAt).getTime() > nowMs;
}

export function canReviewAppointment(item: AppointmentItem): boolean {
  return item.status === AppointmentStatus.Completed && !item.hasReview;
}

export function partitionAppointments(
  items: readonly AppointmentItem[],
  nowMs = Date.now(),
): PartitionedAppointments {
  const upcoming: AppointmentItem[] = [];
  const past: AppointmentItem[] = [];
  const cancelled: AppointmentItem[] = [];

  for (const item of items) {
    if (
      item.status === AppointmentStatus.Cancelled ||
      item.status === AppointmentStatus.NoShow
    ) {
      cancelled.push(item);
    } else if (
      item.status === AppointmentStatus.Completed ||
      new Date(item.startAt).getTime() < nowMs
    ) {
      past.push(item);
    } else {
      upcoming.push(item);
    }
  }

  upcoming.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  past.sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());
  cancelled.sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());

  return { upcoming, past, cancelled };
}

export function formatAppointmentDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} · ${hh}:${min}`;
}
