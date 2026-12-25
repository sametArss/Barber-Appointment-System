import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { AppError } from '@/core/error/AppError';
import type {
  AppointmentItem,
  BranchServiceItem,
  StaffMember,
  TimeSlot,
} from '@/domain/entities/booking';
import type { IBookingRepository } from '@/domain/repositories/IBookingRepository';
import { BookingWizardScreen } from '@/presentation/features/booking/screens/BookingWizardScreen';
import { useBookingDraftStore } from '@/presentation/store/useBookingDraftStore';
import { AppointmentStatus } from '@/types/booking';

const mockServices: BranchServiceItem[] = [
  {
    id: 'bs-1',
    branchId: 'branch-1',
    serviceId: 'srv-1',
    serviceName: 'Saç & Sakal Kesimi',
    description: 'Modern kesim',
    finalPrice: 450,
    finalDurationMinutes: 45,
    isActive: true,
  },
];

const mockStaff: StaffMember[] = [
  {
    id: 'staff-1',
    businessMemberId: 'bm-1',
    userId: 'u-1',
    businessId: 'biz-1',
    fullName: 'Ahmet Usta',
    email: 'ahmet@makas.com',
    phoneNumber: '05551112233',
    biography: '10 yıl deneyim',
    profileImageUrl: null,
    isBookable: true,
    assignedBranchIds: ['branch-1'],
    assignedServiceIds: ['srv-1'],
  },
];

const mockSlots: TimeSlot[] = [
  {
    startTime: '10:00:00',
    endTime: '10:45:00',
    startAtUtc: '2026-12-25T07:00:00Z',
    endAtUtc: '2026-12-25T07:45:00Z',
  },
];

const mockCreatedAppointment: AppointmentItem = {
  id: 'appt-1',
  customerUserId: 'cust-1',
  customerFullName: 'Samet Arslan',
  customerPhoneNumber: '05551234567',
  businessId: 'biz-1',
  branchId: 'branch-1',
  branchName: 'Kadıköy Şubesi',
  staffProfileId: 'staff-1',
  staffFullName: 'Ahmet Usta',
  serviceId: 'srv-1',
  serviceName: 'Saç & Sakal Kesimi',
  startAt: '2026-12-25T07:00:00Z',
  endAt: '2026-12-25T07:45:00Z',
  priceSnapshot: 450,
  durationSnapshot: 45,
  status: AppointmentStatus.Confirmed,
  statusName: 'Confirmed',
  cancellationReason: null,
};

function createRepo(overrides?: Partial<IBookingRepository>): IBookingRepository {
  return {
    getBranchServices: jest.fn().mockResolvedValue(mockServices),
    getBranchStaff: jest.fn().mockResolvedValue(mockStaff),
    getBranchReviews: jest.fn().mockResolvedValue([]),
    getBranchGallery: jest.fn().mockResolvedValue([]),
    getAvailableSlots: jest.fn().mockResolvedValue(mockSlots),
    createAppointment: jest.fn().mockResolvedValue(mockCreatedAppointment),
    getMyAppointments: jest.fn().mockResolvedValue([]),
    getMyFavoriteBranchIds: jest.fn().mockResolvedValue([]),
    toggleFavorite: jest.fn().mockResolvedValue(true),
    ...overrides,
  };
}

function renderWizard(repo: IBookingRepository) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <BookingWizardScreen
        branchId="branch-1"
        onBack={jest.fn()}
        onCompleteNavigateAppointments={jest.fn()}
        repository={repo}
      />
    </QueryClientProvider>,
  );
}

describe('BookingWizardScreen — 4-Step Flow & 409 Conflict Recovery', () => {
  beforeEach(() => {
    useBookingDraftStore.getState().reset();
  });

  it('completes the 4-step booking wizard successfully', async () => {
    const repo = createRepo();
    const { findByTestId, getByTestId, findByText } = await renderWizard(repo);

    // Step 1 -> Select service
    await fireEvent.press(await findByTestId('service-option-srv-1'));
    // Step 2 -> Select staff
    await fireEvent.press(await findByTestId('staff-option-staff-1'));
    // Step 3 -> Select slot & continue
    await fireEvent.press(await findByTestId('slot-10:00'));
    await fireEvent.press(getByTestId('booking-continue-summary-btn'));
    // Step 4 -> Confirm
    await fireEvent.press(await findByTestId('booking-confirm-btn'));

    expect(await findByText('Yeriniz ayrıldı!')).toBeTruthy();
    expect(repo.createAppointment).toHaveBeenCalledTimes(1);
  });

  it('automatically returns to Step 3 and invalidates available-slots on 409 Conflict', async () => {
    const repo = createRepo({
      createAppointment: jest.fn().mockRejectedValue(
        new AppError({ message: 'Bu saat dilimi az önce doldu.', statusCode: 409 }),
      ),
    });

    const { findByTestId, getByTestId } = await renderWizard(repo);

    await fireEvent.press(await findByTestId('service-option-srv-1'));
    await fireEvent.press(await findByTestId('staff-option-staff-1'));
    await fireEvent.press(await findByTestId('slot-10:00'));
    await fireEvent.press(getByTestId('booking-continue-summary-btn'));
    await fireEvent.press(await findByTestId('booking-confirm-btn'));

    // Conflict banner appears back on Step 3
    expect(await findByTestId('booking-conflict-banner')).toBeTruthy();
    expect(useBookingDraftStore.getState().step).toBe(3);
    expect(useBookingDraftStore.getState().selectedSlot).toBeNull();

    // Available slots query invalidated and refetched (initial fetch + post-409 refetch)
    await waitFor(() => {
      expect(repo.getAvailableSlots).toHaveBeenCalledTimes(2);
    });
  });
});
