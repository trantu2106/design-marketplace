
import { useQuery } from "@tanstack/react-query";

import { getProducts } from "@/services/productService";

import type { ProductParams } from "@/types/product";

export const useProducts = (params?: ProductParams) => {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => getProducts(params),
  });
};
