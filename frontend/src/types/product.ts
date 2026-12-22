export type ModerationStatus = "PENDING" | "APPROVED" | "REJECTED";

export type ProductStatus = "ON_SALE" | "STOPPED" | "HIDDEN";

export interface ProductResponse {
  id: number;
  name: string;
  description: string | null;
  price: number;
  categoryId: number;
  categoryName?: string;
  employeeId: number;
  employeeName?: string | null;
  imageUrl: string | null;
  sourceAvailable: boolean;
  sourceFileSizeBytes: number | null;
  sourceMimeType: string | null;
  moderationStatus: ModerationStatus;
  sellingStatus: ProductStatus;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSubmission {
  name: string;
  description: string;
  price: number;
  categoryId: number;
}

export interface ProductParams {
  keyword?: string;
  categoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  moderationStatus?: ModerationStatus;
  sellingStatus?: ProductStatus;
  page?: number;
  size?: number;
  sort?: string;
}
