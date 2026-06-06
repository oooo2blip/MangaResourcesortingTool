export interface ApiResponse<T> {
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  error: string;
  code?: string;
  details?: Array<{ path: string; message: string }>;
}

export interface ImportProgress {
  status: string;
  processed: number;
  total: number;
  errors: number;
}
