import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Headset, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/layout/header";
import ProductCard from "@/components/products/productCard";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/products/ProductImage";
import { useCart } from "@/hooks/useCart";
import {
    removeCartItems,
    setAllCartItemsSelected,
    setCartItemSelected,
} from "@/services/cartService";
import { getProducts } from "@/services/productService";

const formatPrice = (price: number) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);

function getErrorMessage(error: unknown) {
    return error instanceof Error ? error.message : "Không thể cập nhật giỏ hàng.";
}

export function CartPage() {
    const navigate = useNavigate();
    const { items, error: cartError, isLoading } = useCart();
    const [actionError, setActionError] = useState("");
    const {
        data: recommendations,
        isError: recommendationsError,
        refetch: refetchRecommendations,
    } = useQuery({
        queryKey: ["products", "cart-recommendations"],
        queryFn: () => getProducts({
            moderationStatus: "APPROVED",
            sellingStatus: "ON_SALE",
            size: 8,
            page: 0,
        }),
    });

    const selectedItems = items.filter((item) => item.selected);
    const selectedCount = selectedItems.length;
    const cartCount = items.length;
    const subtotal = selectedItems.reduce((total, item) => total + item.price, 0);
    const allSelected = items.length > 0 && items.every((item) => item.selected);

    const performCartAction = async (action: () => void | Promise<void>) => {
        setActionError("");
        try {
            await action();
        } catch (error) {
            setActionError(getErrorMessage(error));
        }
    };

    const selectedProductIds = selectedItems.map((item) => item.productId);
    const suggestedProducts = recommendations?.content
        .filter((product) => !items.some((item) => item.productId === product.id))
        .slice(0, 6) ?? [];

    return (
        <main className="min-h-screen bg-slate-50">
            <Header
                onSearch={() => navigate("/")}
                onSelectCategory={() => navigate("/")}
            />
            <section className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
                <div className="mb-5">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950">Giỏ hàng</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Bạn có {cartCount} sản phẩm trong giỏ hàng
                    </p>
                </div>

                {cartError && (
                    <p className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
                        {cartError}
                    </p>
                )}
                {actionError && (
                    <p className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
                        {actionError}
                    </p>
                )}

                {isLoading ? (
                    <p className="border border-slate-200 bg-white p-8 text-center text-sm text-slate-600" role="status">
                        Đang tải giỏ hàng...
                    </p>
                ) : items.length > 0 && !cartError ? (
                    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
                        <section className="min-w-0 border border-slate-200 bg-white">
                            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
                                <input
                                    type="checkbox"
                                    checked={allSelected}
                                    onChange={(event) => void performCartAction(() =>
                                        setAllCartItemsSelected(event.target.checked, items)
                                    )}
                                    aria-label="Chọn tất cả sản phẩm"
                                    className="size-4 accent-sky-600"
                                />
                                <span className="text-sm font-semibold text-slate-700">Chọn tất cả</span>
                                <span className="ml-auto hidden text-xs text-slate-500 sm:block">
                                    {items.length} sản phẩm
                                </span>
                            </div>

                            <div className="hidden grid-cols-[minmax(0,1fr)_112px_28px] gap-3 border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-xs font-medium text-slate-500 xl:grid">
                                <span>Sản phẩm</span>
                                <span className="text-right">Giá</span>
                                <span aria-label="Thao tác" />
                            </div>

                            {items.map((item) => (
                                <CartProductRow
                                    key={item.productId}
                                    item={item}
                                    onSelectedChange={(selected) =>
                                        void performCartAction(() =>
                                            setCartItemSelected(item.productId, selected, items)
                                        )
                                    }
                                    onRemove={() =>
                                        void performCartAction(() => removeCartItems([item.productId]))
                                    }
                                />
                            ))}

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:px-5">
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 disabled:cursor-not-allowed disabled:opacity-40"
                                    disabled={selectedProductIds.length === 0}
                                    onClick={() => void performCartAction(() => removeCartItems(selectedProductIds))}
                                >
                                    <Trash2 className="size-3.5" />
                                    Xóa sản phẩm đã chọn
                                </button>
                                <span className="text-xs text-slate-500">
                                    Đã chọn {selectedCount} sản phẩm
                                </span>
                            </div>
                        </section>

                        <aside className="border border-slate-200 bg-white p-5">
                            <h2 className="border-b border-slate-200 pb-3 font-semibold text-slate-900">
                                Tóm tắt đơn hàng
                            </h2>
                            <div className="space-y-3 py-4 text-sm">
                                <div className="flex justify-between gap-3 text-slate-600">
                                    <span>Tạm tính ({selectedCount} sản phẩm)</span>
                                    <span className="font-medium text-slate-800">{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex justify-between gap-3 text-slate-600">
                                    <span>Giảm giá</span>
                                    <span>{formatPrice(0)}</span>
                                </div>
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                                <span className="font-semibold text-slate-900">Tổng cộng</span>
                                <span className="text-xl font-bold text-sky-700">{formatPrice(subtotal)}</span>
                            </div>
                            <Button
                                className="mt-5 h-11 w-full rounded-sm bg-sky-600 font-semibold text-white hover:bg-sky-700"
                                disabled={selectedCount === 0}
                                onClick={() => navigate("/checkout")}
                            >
                                Tiến hành đặt hàng
                            </Button>
                            <Button
                                variant="outline"
                                className="mt-2 h-10 w-full rounded-sm"
                                onClick={() => navigate("/")}
                            >
                                Tiếp tục mua sắm
                            </Button>
                            <div className="mt-4 space-y-4 border-t border-slate-200 pt-4 text-xs text-slate-600">
                                <p className="flex items-center gap-3">
                                    <Download className="size-6 shrink-0 text-sky-700" aria-hidden="true" />
                                    <span>
                                        <span className="block font-semibold text-slate-800">Tải về ngay sau khi thanh toán</span>
                                        <span className="mt-0.5 block">Nhận file thiết kế ngay lập tức</span>
                                    </span>
                                </p>
                                <p className="flex items-center gap-3">
                                    <ShieldCheck className="size-6 shrink-0 text-sky-700" aria-hidden="true" />
                                    <span>
                                        <span className="block font-semibold text-slate-800">Đảm bảo chất lượng</span>
                                        <span className="mt-0.5 block">Sản phẩm đúng như mô tả</span>
                                    </span>
                                </p>
                                <p className="flex items-center gap-3">
                                    <Headset className="size-6 shrink-0 text-sky-700" aria-hidden="true" />
                                    <span>
                                        <span className="block font-semibold text-slate-800">Hỗ trợ 24/7</span>
                                        <span className="mt-0.5 block">Luôn sẵn sàng hỗ trợ bạn</span>
                                    </span>
                                </p>
                            </div>
                        </aside>
                    </div>
                ) : !cartError ? (
                    <div className="border border-slate-200 bg-white px-6 py-12 text-center">
                        <ShoppingBag className="mx-auto size-12 text-slate-300" />
                        <h2 className="mt-4 text-lg font-semibold text-slate-900">Giỏ hàng đang trống</h2>
                        <p className="mt-1 text-sm text-slate-500">Chọn một mẫu thiết kế bạn yêu thích để thêm vào giỏ.</p>
                        <Button className="mt-5 rounded-sm bg-sky-600 text-white hover:bg-sky-700" onClick={() => navigate("/")}>
                            <ArrowLeft className="mr-2 size-4" />
                            Xem sản phẩm
                        </Button>
                    </div>
                ) : null}

                <section className="mt-8">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900">Có thể bạn cũng thích</h2>
                        <Link to="/" className="text-sm font-medium text-sky-700 hover:text-sky-900">
                            Xem thêm
                        </Link>
                    </div>
                    {recommendationsError ? (
                        <div className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">
                            <p>Không tải được sản phẩm gợi ý.</p>
                            <button
                                type="button"
                                className="mt-2 font-semibold underline"
                                onClick={() => void refetchRecommendations()}
                            >
                                Thử lại
                            </button>
                        </div>
                    ) : suggestedProducts.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                            {suggestedProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    ) : (
                        <p className="border border-slate-200 bg-white p-5 text-sm text-slate-500">
                            Chưa có gợi ý sản phẩm.
                        </p>
                    )}
                </section>
            </section>
        </main>
    );
}

function CartProductRow({
    item,
    onSelectedChange,
    onRemove,
}: {
    item: ReturnType<typeof useCart>["items"][number];
    onSelectedChange: (selected: boolean) => void;
    onRemove: () => void;
}) {
    return (
        <article className="relative grid gap-4 border-b border-slate-100 px-4 py-4 last:border-b-0 sm:px-5 xl:grid-cols-[minmax(0,1fr)_112px_28px] xl:items-center xl:gap-3">
            <div className="flex min-w-0 items-start gap-3">
                <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={(event) => onSelectedChange(event.target.checked)}
                    aria-label={`Chọn ${item.name}`}
                    className="mt-1 size-4 shrink-0 accent-sky-600"
                />
                <Link
                    to={`/products/${item.productId}`}
                    className="flex min-w-0 flex-1 items-start gap-3"
                >
                            <ProductImage
                                productId={item.productId}
                                imageUrl={item.imageUrl}
                                alt={`Ảnh ${item.name}`}
                                className="size-20 shrink-0 object-cover"
                            />
                    <span className="min-w-0">
                        <span className="block line-clamp-2 text-sm font-semibold text-slate-800 hover:text-sky-700">
                            {item.name}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">Danh mục: {item.categoryName}</span>
                        <span className="mt-1 block text-xs text-slate-500">Sản phẩm thiết kế số</span>
                    </span>
                </Link>
            </div>

            <div className="flex items-center justify-between text-sm xl:block xl:text-right">
                <span className="text-xs text-slate-500 xl:hidden">Giá</span>
                <span className="font-medium text-slate-700">{formatPrice(item.price)}</span>
            </div>

            <button
                type="button"
                aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                className="absolute right-4 top-4 text-slate-400 hover:text-red-600 xl:static xl:justify-self-end"
                onClick={onRemove}
            >
                <Trash2 className="size-4" />
            </button>
        </article>
    );
}
