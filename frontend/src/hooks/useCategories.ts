import { useQuery } from "@tanstack/react-query";
import { getCategories } from "@/services/categoryService";
import type { CategoryParams } from "@/types/category";

export const useCategories = (params?: CategoryParams) => {
  return useQuery({
    queryKey: ["categories", params],
    staleTime: 60000,
    queryFn: () => getCategories(params),
  });
};
