/**
 * OpenAPI-ready Backend API Sözleşmeleri (BarberBooking.Shared.Results).
 * İleride `.NET 10 /openapi/v1.json` çıktısından `openapi-typescript` ile
 * üretilecek tiplerle sıfır kırılımla değiştirilebilir.
 */
export interface ResultDto {
  success: boolean;
  message: string | null;
  statusCode: number;
  errors: string[] | null;
}

export interface DataResultDto<T> extends ResultDto {
  data: T | null;
}

export interface ErrorResponseDto {
  success: false;
  statusCode: number;
  message: string;
  details?: string | null;
  traceId: string;
  timestamp: string;
  validationErrors?: Record<string, string[]> | null;
}
