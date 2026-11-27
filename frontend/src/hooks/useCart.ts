import { useCallback, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CART_UPDATED_EVENT, getCartItems } from "@/services/cartService";

const CART_QUERY_KEY = ["cart"];

export function useCart() {
    const queryClient = useQueryClient();
    const query = useQuery({
        queryKey: CART_QUERY_KEY,
        queryFn: getCartItems,
    });

    const refresh = useCallback(async () => {
        await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    }, [queryClient]);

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
