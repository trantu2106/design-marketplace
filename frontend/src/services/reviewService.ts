import api from "@/lib/axios";
import type { PageResponse } from "@/types/category";

export interface ProductReview {
    id: number;
    customerId: number;
    customerName: string;
    productId: number;
    rating: number;
    comment: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface EmployeeReview {
    id: number;
    productId: number;
    productName: string;
    customerName: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    orderId: number;
    orderCode: string;
    orderCreatedAt: string;
}

export async function getEmployeeReviews(params: {
    page: number;
    size: number;
}) {
    const response = await api.get<PageResponse<EmployeeReview>>("/employee/reviews", { params });
    return response.data;
}

export async function getProductReviews(productId: number, page = 0, size = 10) {
    const response = await api.get<PageResponse<ProductReview>>(
        `/reviews/products/${productId}`,
        { params: { page, size } },
    );
    return response.data;
}

export async function getMyReview(productId: number): Promise<ProductReview | null> {
    const response = await api.get<ProductReview | null>(`/reviews/products/${productId}/my`);
    return response.data;
}

export async function upsertProductReview(
    productId: number,
    payload: { rating: number; comment: string },
): Promise<ProductReview> {
    const response = await api.post<ProductReview>(
        `/reviews/products/${productId}`,
        payload,
    );
    return response.data;
}
