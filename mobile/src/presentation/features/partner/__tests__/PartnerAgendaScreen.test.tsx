import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import type { IPartnerRepository } from '@/domain/repositories/IPartnerRepository';
import { PartnerAgendaScreen } from '@/presentation/features/partner/screens/PartnerAgendaScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { AppointmentStatus } from '@/types/booking';

describe('PartnerAgendaScreen', () => {
  beforeEach(() => {
    useAuthStore.getState().setSession({
      user: {
        id: 'emp-1',
        fullName: 'Ahmet Usta',
        email: 'ahmet@makasstudio.com',
        phoneNumber: '05551112233',
        roles: ['Employee'],
        businessId: 'biz-1',
      },
      accessToken: 'tok',
      refreshToken: 'ref',
      accessTokenExpiresAt: '2026-12-26T00:00:00Z',
      refreshTokenExpiresAt: '2027-01-25T00:00:00Z',
    });
  });

  it('displays daily agenda KPIs and marks appointment as completed', async () => {
    const repo: IPartnerRepository = {
      getMyBranches: jest.fn().mockResolvedValue([]),
      getMyWorkplaces: jest.fn().mockResolvedValue([]),
      getBranchAppointments: jest.fn().mockResolvedValue([]),
      getMyWorkAppointments: jest.fn().mockResolvedValue([
        {
          id: 'appt-42',
          customerUserId: 'c1',
          customerFullName: 'Mehmet Yılmaz',
          customerPhoneNumber: '05559998877',
          businessId: 'biz-1',
          branchId: 'br-1',
          branchName: 'Kadıköy Şubesi',
          staffProfileId: 'st-1',
          staffFullName: 'Ahmet Usta',
          serviceId: 's-1',
          serviceName: 'Saç & Sakal',
          startAt: '2026-12-25T15:00:00Z',
          endAt: '2026-12-25T15:45:00Z',
          priceSnapshot: 450,
          durationSnapshot: 45,
          status: AppointmentStatus.Confirmed,
          statusName: 'Confirmed',
          cancellationReason: null,
        },
      ]),
      updateAppointmentStatus: jest.fn().mockResolvedValue(undefined),
      getBusinessMedia: jest.fn().mockResolvedValue([]),
      uploadBranchPhoto: jest.fn(),
      setCoverPhoto: jest.fn(),
      deletePhoto: jest.fn(),
    };

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    const { findByTestId, findAllByText } = await render(
      <QueryClientProvider client={client}>
        <PartnerAgendaScreen repository={repo} />
      </QueryClientProvider>,
    );

    expect((await findAllByText('Mehmet Yılmaz')).length).toBeGreaterThanOrEqual(1);
    const activeKpi = await findByTestId('kpi-active-count');
    expect(activeKpi.props.children).toBe(1);

    await fireEvent.press(await findByTestId('complete-appt-appt-42'));

    await waitFor(() => {
      expect(repo.updateAppointmentStatus).toHaveBeenCalledWith(
        { appointmentId: 'appt-42', newStatus: AppointmentStatus.Completed },
        false,
      );
    });
  });
});
