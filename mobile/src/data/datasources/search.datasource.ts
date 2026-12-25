import { httpClient } from '@/core/network/httpClient';
import type {
  BranchSearchResponseDto,
  DataResultDto,
  NearbyBranchesQueryDto,
} from '@/types';

export const searchDatasource = {
  async getNearbyBranches(
    query: NearbyBranchesQueryDto,
  ): Promise<DataResultDto<BranchSearchResponseDto[]>> {
    const { data } = await httpClient.get<DataResultDto<BranchSearchResponseDto[]>>(
      '/api/search/nearby',
      {
        params: {
          latitude: query.latitude,
          longitude: query.longitude,
          ...(query.radiusKm && query.radiusKm > 0 ? { radiusKm: query.radiusKm } : {}),
          ...(query.queryText?.trim() ? { queryText: query.queryText.trim() } : {}),
          ...(query.city?.trim() ? { city: query.city.trim() } : {}),
          ...(query.district?.trim() ? { district: query.district.trim() } : {}),
          pageNumber: query.pageNumber ?? 1,
          pageSize: query.pageSize ?? 20,
        },
      },
    );
    return data;
  },

  async getBranch(branchId: string): Promise<DataResultDto<BranchSearchResponseDto>> {
    const { data } = await httpClient.get<DataResultDto<BranchSearchResponseDto>>(
      `/api/search/branch/${branchId}`,
    );
    return data;
  },
};
