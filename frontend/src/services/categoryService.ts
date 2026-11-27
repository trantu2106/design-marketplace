import api from "@/lib/axios";
import type { CategoryParams, CategoryResponse, PageResponse } from "@/types/category";

export const getCategories = async (
  params?: CategoryParams
): Promise<PageResponse<CategoryResponse>> => {
  const response = await api.get<PageResponse<CategoryResponse>>(
    "/categories",
    { params }
  );

  return response.data;
};