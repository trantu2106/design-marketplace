export type CategoryStatus = "ACTIVE" | "INACTIVE";

// Category Response
export interface CategoryResponse {
  id: number;
  name: string;
  description: string | null;
  status: CategoryStatus;
  createdAt: string;
  updatedAt: string;
}

// Sort Response
export interface SortResponse {
  empty: boolean;
  sorted: boolean;
  unsorted: boolean;
}

// Pageable Response
export interface PageableResponse {
  offset: number;
  pageNumber: number;
  pageSize: number;
  paged: boolean;
  unpaged: boolean;
  sort: SortResponse;
}

// Pagination Response
export interface PageResponse<T> {
  content: T[];
  empty: boolean;
  first: boolean;
  last: boolean;
  number: number;
  numberOfElements: number;
  pageable: PageableResponse;
  size: number;
  sort: SortResponse;
  totalElements: number;
  totalPages: number;
}

// Category Query Params
export interface CategoryParams {
  page?: number;
  size?: number;
  sort?: string;
  keyword?: string;
  status?: CategoryStatus;
}