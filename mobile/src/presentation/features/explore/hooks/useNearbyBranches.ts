import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { searchRepository } from '@/data/repositories/search.repository';
import type { ISearchRepository } from '@/domain/repositories/IBookingRepository';
import type { NearbyBranchesQueryDto } from '@/types/booking';

export const DEFAULT_COORDS = { latitude: 40.991, longitude: 29.022 };

export const QUERY_KEYS = {
  nearbyBranches: (query: NearbyBranchesQueryDto) => ['nearby-branches', query] as const,
  branchDetail: (branchId: string) => ['branch-detail', branchId] as const,
  branchServices: (branchId: string) => ['branch-services', branchId] as const,
  branchStaff: (branchId: string) => ['branch-staff', branchId] as const,
  branchReviews: (branchId: string) => ['branch-reviews', branchId] as const,
  branchGallery: (branchId: string) => ['branch-gallery', branchId] as const,
  availableSlots: (branchId: string, staffProfileId: string, serviceId: string, date: string) =>
    ['available-slots', branchId, staffProfileId, serviceId, date] as const,
  myAppointments: () => ['my-appointments'] as const,
  myFavoriteIds: () => ['my-favorite-ids'] as const,
};

export function useUserLocation() {
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [locationLabel, setLocationLabel] = useState('İstanbul');
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (active) setPermissionDenied(true);
          return;
        }
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (!active) return;
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationLabel('Konumun');
      } catch {
        // Fallback coordinates
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return { coords, locationLabel, permissionDenied };
}

export function useNearbyBranches(
  query: NearbyBranchesQueryDto,
  repo: ISearchRepository = searchRepository,
) {
  return useQuery({
    queryKey: QUERY_KEYS.nearbyBranches(query),
    queryFn: () => repo.getNearbyBranches(query),
  });
}
