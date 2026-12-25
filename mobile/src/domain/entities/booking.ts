import type {
  AppointmentResponseDto,
  AvailableSlotDto,
  BranchSearchResponseDto,
  BranchServiceResponseDto,
  BusinessMediaItemDto,
  ReviewResponseDto,
  StaffResponseDto,
} from '@/types/booking';

export type BranchSummary = BranchSearchResponseDto;
export type BranchServiceItem = BranchServiceResponseDto;
export type StaffMember = StaffResponseDto;
export type TimeSlot = AvailableSlotDto;
export type AppointmentItem = AppointmentResponseDto;
export type BranchReview = ReviewResponseDto;
export type BranchPhoto = BusinessMediaItemDto;

export type BookingStep = 1 | 2 | 3 | 4;

export interface BookingDateOption {
  /** YYYY-MM-DD */
  isoDate: string;
  dayShort: string;
  dayNumber: string;
  monthShort: string;
  isToday: boolean;
}

export interface SlotGroups {
  morning: TimeSlot[];
  afternoon: TimeSlot[];
  evening: TimeSlot[];
}

const DAY_NAMES_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MONTH_NAMES_TR = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

export function formatCurrencyTRY(amount: number): string {
  return `₺${Math.round(amount).toLocaleString('tr-TR')}`;
}

export function formatDistanceLabel(distanceKm?: number, distanceMeters?: number): string {
  if (typeof distanceKm === 'number' && distanceKm >= 1) {
    return `${distanceKm.toFixed(1)} km`;
  }
  if (typeof distanceMeters === 'number' && distanceMeters > 0) {
    return `${Math.round(distanceMeters)} m`;
  }
  return '';
}

export function formatSlotTime(timeStr: string): string {
  // "09:30:00" -> "09:30"
  return timeStr.slice(0, 5);
}

export function buildUpcomingDates(days = 14, baseDate: Date = new Date()): BookingDateOption[] {
  const result: BookingDateOption[] = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    result.push({
      isoDate: `${yyyy}-${mm}-${dd}`,
      dayShort: i === 0 ? 'Bugün' : DAY_NAMES_TR[d.getDay()],
      dayNumber: String(d.getDate()),
      monthShort: MONTH_NAMES_TR[d.getMonth()],
      isToday: i === 0,
    });
  }
  return result;
}

export function groupSlotsByPeriod(slots: readonly TimeSlot[]): SlotGroups {
  const groups: SlotGroups = { morning: [], afternoon: [], evening: [] };
  for (const slot of slots) {
    const hour = Number.parseInt(slot.startTime.slice(0, 2), 10);
    if (hour < 12) {
      groups.morning.push(slot);
    } else if (hour < 17) {
      groups.afternoon.push(slot);
    } else {
      groups.evening.push(slot);
    }
  }
  return groups;
}
