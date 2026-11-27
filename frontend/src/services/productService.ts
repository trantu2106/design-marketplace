
import api from "@/lib/axios";

import type {
  ProductParams,
  ProductResponse,
  ProductStatus,
  ProductSubmission,
} from "@/types/product";

import type { PageResponse } from "@/types/category";

export const getProducts = async (
  params?: ProductParams
): Promise<PageResponse<ProductResponse>> => {
  const publicParams = { ...params };
  delete publicParams.moderationStatus;
  delete publicParams.sellingStatus;
  const response = await api.get<PageResponse<ProductResponse>>(
    "/products",
    { params: publicParams }
  );

  return response.data;
};

export const getProductById = async (
  id: number
): Promise<ProductResponse> => {
  const response = await api.get<ProductResponse>(`/products/${id}`);

  return response.data;
};

export const createProduct = async (
  request: ProductSubmission,
  image: File,
  source: File
): Promise<ProductResponse> => {
  const formData = new FormData();
  formData.append(
    "product",
    new Blob([JSON.stringify(request)], { type: "application/json" })
  );
  formData.append("image", image);
  formData.append("source", source);
  const response = await api.post<ProductResponse>("/products", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

export const getProductSource = async (productId: number): Promise<Blob> => {
  const response = await api.get<Blob>(`/products/${productId}/source`, {
    responseType: "blob",
  });
  return response.data;
};

export const getProductSourceDownload = async (
  productId: number
): Promise<{ blob: Blob; fileName: string }> => {
  const response = await api.get<Blob>(`/products/${productId}/source`, {
    responseType: "blob",
  });
  const disposition = response.headers["content-disposition"] as string | undefined;
  const encodedName = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plainName = disposition?.match(/filename="?([^";]+)"?/i)?.[1];
  let fileName = `product-${productId}-source`;
  if (encodedName) {
    try {
      fileName = decodeURIComponent(encodedName);
    } catch {
      fileName = plainName ?? fileName;
    }
  } else if (plainName) {
    fileName = plainName;
  }
  return { blob: response.data, fileName };
};

export const getProductImage = async (productId: number): Promise<Blob> => {
  const response = await api.get<Blob>(`/products/${productId}/image`, {
    responseType: "blob",
  });
  return response.data;
};

export const getEmployeeProducts = async (
  params?: Pick<ProductParams, "page" | "size">
): Promise<PageResponse<ProductResponse>> => {
  const response = await api.get<PageResponse<ProductResponse>>(
    "/products/employee",
    { params }
  );
  return response.data;
};

export const getEmployeeProductById = async (
  id: number
): Promise<ProductResponse> => {
  const response = await api.get<ProductResponse>(`/products/employee/${id}`);
  return response.data;
};

export const updateProduct = async (
  id: number,
  request: ProductSubmission
): Promise<ProductResponse> => {
  const response = await api.put<ProductResponse>(`/products/${id}`, request);
  return response.data;
};

export const changeProductStatus = async (
  id: number,
  status: ProductStatus
): Promise<ProductResponse> => {
  const response = await api.patch<ProductResponse>(
    `/products/${id}/status`,
    null,
    { params: { status } }
  );
  return response.data;
};

export const getPendingAdminProducts = async (
  params?: Pick<ProductParams, "page" | "size">
): Promise<PageResponse<ProductResponse>> => {
  const response = await api.get<PageResponse<ProductResponse>>(
    "/admin/products/pending",
    { params }
  );
  return response.data;
};

export const getAdminProducts = async (
  params?: ProductParams
): Promise<PageResponse<ProductResponse>> => {
  const response = await api.get<PageResponse<ProductResponse>>(
    "/admin/products",
    { params }
  );
  return response.data;
};

export const getAdminProductById = async (
  id: number
): Promise<ProductResponse> => {
  const response = await api.get<ProductResponse>(`/admin/products/${id}`);
  return response.data;
};

export const approveAdminProduct = async (
  id: number
): Promise<ProductResponse> => {
  const response = await api.patch<ProductResponse>(`/admin/products/${id}/approve`);
  return response.data;
};

export const rejectAdminProduct = async (
  id: number,
  reason: string
): Promise<ProductResponse> => {
  const response = await api.patch<ProductResponse>(
    `/admin/products/${id}/reject`,
    { reason }
  );
  return response.data;
};
