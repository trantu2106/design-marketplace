import { account as currentAccount } from "@/lib/market";
import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CART_UPDATED_EVENT, getCartItems } from "@/services/cartService";

export function useCart() {
  const account = currentAccount()?.id;
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["cart", account],
    queryFn: getCartItems,
    enabled: !!localStorage.getItem("accessToken"),
    staleTime: 30000,
  });

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries(
      { queryKey: ["cart", account], refetchType: "active" },
      { cancelRefetch: false },
    );
  }, [queryClient, account]);

  useEffect(() => {
    const handleCartUpdate = () => void refresh();
    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdate);
    window.addEventListener("storage", handleCartUpdate);
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdate);
      window.removeEventListener("storage", handleCartUpdate);
    };
  }, [refresh]);

  return {
    items: query.data ?? [],
    error: query.error instanceof Error ? query.error.message : "",
    isLoading: query.isLoading,
    refresh,
  };
}
