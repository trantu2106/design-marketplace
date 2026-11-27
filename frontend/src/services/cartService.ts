import axios from "axios";
import api from "@/lib/axios";

const CART_SELECTION_STORAGE_KEY = "design-marketplace-cart-selection";
export const CART_UPDATED_EVENT = "design-marketplace-cart-updated";

export interface CartItem {
    id: number;
    cartId: number;
    productId: number;
    name: string;
    price: number;
    categoryName: string;
    imageUrl: string | null;
    addedAt: string;
    selected: boolean;
}

type CartItemResponse = Omit<CartItem, "selected">;

interface CartResponse {
    id: number | null;
    customerId: number;
    createdAt: string | null;
    updatedAt: string | null;
    items: CartItemResponse[];
}

function getSelectionStorageKey() {
    const accountValue = localStorage.getItem("account");
    if (accountValue) {
        try {
            const account: unknown = JSON.parse(accountValue);
            if (typeof account === "object" && account !== null) {
                const id = (account as Record<string, unknown>).id;
                if (Number.isSafeInteger(id) && Number(id) > 0) {
                    return `${CART_SELECTION_STORAGE_KEY}:${id}`;
                }
            }
        } catch {
            return CART_SELECTION_STORAGE_KEY;
        }
    }
    return CART_SELECTION_STORAGE_KEY;
}

function readSelectedProductIds(): Set<number> | null {
    const storedSelection = localStorage.getItem(getSelectionStorageKey());
    if (storedSelection === null) return null;

    let parsedSelection: unknown;
    try {
        parsedSelection = JSON.parse(storedSelection);
    } catch {
        throw new Error("Trạng thái chọn sản phẩm trong giỏ không đọc được.");
    }
    if (
        !Array.isArray(parsedSelection)
        || !parsedSelection.every((id) => Number.isSafeInteger(id) && Number(id) > 0)
    ) {
        throw new Error("Trạng thái chọn sản phẩm trong giỏ không hợp lệ.");
    }
    return new Set(parsedSelection as number[]);
}

function saveSelectedProductIds(productIds: number[]) {
    localStorage.setItem(getSelectionStorageKey(), JSON.stringify([...new Set(productIds)]));
}

function getApiErrorMessage(error: unknown, fallback: string) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? fallback;
    }
    return error instanceof Error ? error.message : fallback;
}

function notifyCartUpdated() {
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export async function getCartItems(): Promise<CartItem[]> {
    try {
        const response = await api.get<CartResponse>("/cart");
        const selectedProductIds = readSelectedProductIds();
        return response.data.items.map((item) => ({
            ...item,
            selected: selectedProductIds === null || selectedProductIds.has(item.productId),
        }));
    } catch (error) {
        throw new Error(getApiErrorMessage(error, "Không thể tải giỏ hàng."), { cause: error });
    }
}

export async function addToCart(productId: number) {
    try {
        await api.post<CartResponse>("/cart/items", { productId });
        const selectedProductIds = readSelectedProductIds();
        if (selectedProductIds !== null) {
            selectedProductIds.add(productId);
            saveSelectedProductIds([...selectedProductIds]);
        }
        notifyCartUpdated();
    } catch (error) {
        throw new Error(getApiErrorMessage(error, "Không thể thêm sản phẩm vào giỏ hàng."), { cause: error });
    }
}

export function setCartItemSelected(
    productId: number,
    selected: boolean,
    items: CartItem[],
) {
    const selectedProductIds = new Set(
        items.filter((item) => item.selected).map((item) => item.productId),
    );
    if (selected) {
        selectedProductIds.add(productId);
    } else {
        selectedProductIds.delete(productId);
    }
    saveSelectedProductIds([...selectedProductIds]);
    notifyCartUpdated();
}

export function setAllCartItemsSelected(selected: boolean, items: CartItem[]) {
    saveSelectedProductIds(
        selected ? items.map((item) => item.productId) : [],
    );
    notifyCartUpdated();
}

export async function removeCartItems(productIds: number[]) {
    if (productIds.length === 0) return;
    try {
        await api.delete("/cart/items", { data: { productIds } });
        const selectedProductIds = readSelectedProductIds();
        if (selectedProductIds !== null) {
            const removedIds = new Set(productIds);
            saveSelectedProductIds(
                [...selectedProductIds].filter((productId) => !removedIds.has(productId)),
            );
        }
        notifyCartUpdated();
    } catch (error) {
        throw new Error(getApiErrorMessage(error, "Không thể xóa sản phẩm khỏi giỏ hàng."), { cause: error });
    }
}

export function clearCartSelection(productIds: number[]) {
    const selectedProductIds = readSelectedProductIds();
    if (selectedProductIds !== null) {
        const removedIds = new Set(productIds);
        saveSelectedProductIds([...selectedProductIds].filter((productId) => !removedIds.has(productId)));
    }
    notifyCartUpdated();
}
