import { create } from 'zustand';
import {
  buildUpcomingDates,
  type BookingStep,
  type BranchServiceItem,
  type StaffMember,
  type TimeSlot,
} from '@/domain/entities/booking';

interface BookingDraftState {
  branchId: string | null;
  branchName: string | null;
  step: BookingStep;
  selectedService: BranchServiceItem | null;
  selectedStaff: StaffMember | null;
  selectedDate: string;
  selectedSlot: TimeSlot | null;
  conflictNotice: string | null;

  initBooking: (branchId: string, branchName?: string, preselectedService?: BranchServiceItem | null) => void;
  setStep: (step: BookingStep) => void;
  selectService: (service: BranchServiceItem) => void;
  selectStaff: (staff: StaffMember) => void;
  selectDate: (isoDate: string) => void;
  selectSlot: (slot: TimeSlot) => void;
  handleSlotConflict: (message?: string) => void;
  clearConflictNotice: () => void;
  reset: () => void;
}

const getTodayIso = () => buildUpcomingDates(1)[0].isoDate;

export const useBookingDraftStore = create<BookingDraftState>((set) => ({
  branchId: null,
  branchName: null,
  step: 1,
  selectedService: null,
  selectedStaff: null,
  selectedDate: getTodayIso(),
  selectedSlot: null,
  conflictNotice: null,

  initBooking: (branchId, branchName, preselectedService) =>
    set({
      branchId,
      branchName: branchName ?? null,
      step: preselectedService ? 2 : 1,
      selectedService: preselectedService ?? null,
      selectedStaff: null,
      selectedDate: getTodayIso(),
      selectedSlot: null,
      conflictNotice: null,
    }),

  setStep: (step) => set({ step }),

  selectService: (selectedService) =>
    set({
      selectedService,
      selectedSlot: null,
      conflictNotice: null,
    }),

  selectStaff: (selectedStaff) =>
    set({
      selectedStaff,
      selectedSlot: null,
      conflictNotice: null,
    }),

  selectDate: (selectedDate) =>
    set({
      selectedDate,
      selectedSlot: null,
      conflictNotice: null,
    }),

  selectSlot: (selectedSlot) =>
    set({
      selectedSlot,
      conflictNotice: null,
    }),

  // 409 Conflict kurtarma: Adım 3'e geri dön, çakışan slotu temizle ve bilgilendir
  handleSlotConflict: (message) =>
    set({
      step: 3,
      selectedSlot: null,
      conflictNotice:
        message || 'Seçtiğiniz saat az önce başka bir müşteri tarafından alındı. Güncel müsait saatler yenilendi.',
    }),

  clearConflictNotice: () => set({ conflictNotice: null }),

  reset: () =>
    set({
      branchId: null,
      branchName: null,
      step: 1,
      selectedService: null,
      selectedStaff: null,
      selectedDate: getTodayIso(),
      selectedSlot: null,
      conflictNotice: null,
    }),
}));
