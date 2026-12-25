import { AppError, normalizeError } from '@/core/error/AppError';
import { searchDatasource } from '@/data/datasources/search.datasource';
import type { BranchSummary } from '@/domain/entities/booking';
import type { ISearchRepository } from '@/domain/repositories/IBookingRepository';
import type { NearbyBranchesQueryDto } from '@/types/booking';

export class SearchRepository implements ISearchRepository {
  async getNearbyBranches(query: NearbyBranchesQueryDto): Promise<BranchSummary[]> {
    try {
      const res = await searchDatasource.getNearbyBranches(query);
      if (!res.success || !res.data) {
        throw new AppError({
          message: res.message || 'Salonlar listelenemedi.',
          statusCode: res.statusCode,
        });
      }
      return res.data;
    } catch (error) {
      throw normalizeError(error, 'Yakındaki salonlar alınamadı.');
    }
  }

  async getBranch(branchId: string): Promise<BranchSummary> {
    try {
      const res = await searchDatasource.getBranch(branchId);
      if (!res.success || !res.data) {
        throw new AppError({
          message: res.message || 'Şube bilgisi bulunamadı.',
          statusCode: res.statusCode,
        });
      }
      return res.data;
    } catch (error) {
      throw normalizeError(error, 'Şube detayı alınamadı.');
    }
  }
}

export const searchRepository: ISearchRepository = new SearchRepository();
