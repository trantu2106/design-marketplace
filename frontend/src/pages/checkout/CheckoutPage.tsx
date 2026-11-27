import axios from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Header from "@/components/layout/header";
import { ProductImage } from "@/components/products/ProductImage";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import { clearCartSelection } from "@/services/cartService";
import { createOrder } from "@/services/orderService";

const formatPrice = (price: number) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);

export function CheckoutPage() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { items, error: cartError, isLoading } = useCart();
    const selectedItems = items.filter((item) => item.selected);
    const subtotal = selectedItems.reduce((total, item) => total + item.price, 0);
    const createOrderMutation = useMutation({
        mutationFn: createOrder,
        onSuccess: (order, productIds) => {
            clearCartSelection(productIds);
            navigate(`/payment/${order.id}`);
            void Promise.all([
                queryClient.invalidateQueries({ queryKey: ["cart"] }),
                queryClient.invalidateQueries({ queryKey: ["admin-orders"] }),
                queryClient.invalidateQueries({ queryKey: ["admin-report"] }),
            ]);
        },
    });

    const orderErrorMessage = createOrderMutation.error
        ? axios.isAxiosError<{ message?: string }>(createOrderMutation.error)
            ? createOrderMutation.error.response?.data?.message ?? "Không thể tạo đơn hàng."
            : createOrderMutation.error.message
        : "";

    if (!isLoading && !cartError && selectedItems.length === 0) {
        return <Navigate to="/cart" replace />;
    }

    return (
        <main className="min-h-screen bg-slate-50">
            <Header
                onSearch={() => navigate("/")}
                onSelectCategory={() => navigate("/")}
            />
            <section className="mx-auto max-w-[1100px] px-4 py-7 sm:px-6 lg:px-8">
                <h1 className="text-2xl font-bold tracking-tight text-slate-950">Thanh toán</h1>

                {isLoading ? (
                    <p className="mt-5 border border-slate-200 bg-white p-6 text-sm text-slate-600" role="status">
                        Đang tải giỏ hàng...
                    </p>
                ) : cartError ? (
                    <p className="mt-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
                        {cartError}
                    </p>
                ) : (
                    <>
                        <div className="mt-5 border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900" role="status">
                            <h2 className="font-semibold">Tạo đơn hàng trước, thanh toán demo ở bước tiếp theo</h2>
                            <p>
                                Đơn hàng được lưu ở trạng thái chờ thanh toán. Sau khi tạo, bạn sẽ sang trang thanh toán demo;
                                không có giao dịch tiền thật.
                            </p>
                        </div>

                        {orderErrorMessage && (
                            <p className="mt-4 border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
                                {orderErrorMessage}
                            </p>
                        )}

                        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                            <section className="border border-slate-200 bg-white">
                                <h2 className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-900">
                                    Sản phẩm đã chọn ({selectedItems.length})
                                </h2>
                                <ul className="divide-y divide-slate-100">
                                    {selectedItems.map((item) => (
                                        <li key={item.productId} className="flex items-center gap-3 px-4 py-3">
                                            <ProductImage
                                                productId={item.productId}
                                                imageUrl={item.imageUrl}
                                                alt={`Ảnh ${item.name}`}
                                                className="size-14 shrink-0 object-cover"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="line-clamp-2 text-sm font-semibold text-slate-800">
                                                    {item.name}
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">{item.categoryName}</p>
                                            </div>
                                            <span className="shrink-0 text-sm font-semibold text-sky-700">
                                                {formatPrice(item.price)}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </section>

                            <aside className="border border-slate-200 bg-white p-5">
                                <h2 className="border-b border-slate-200 pb-3 font-semibold text-slate-900">
                                    Tóm tắt
                                </h2>
                                <div className="flex justify-between gap-3 py-4 text-sm">
                                    <span className="text-slate-600">Tạm tính</span>
                                    <span className="font-medium text-slate-800">{formatPrice(subtotal)}</span>
                                </div>
                                <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                                    <span className="font-semibold text-slate-900">Tổng cộng</span>
                                    <span className="text-lg font-bold text-sky-700">{formatPrice(subtotal)}</span>
                                </div>
                                <Button
                                    className="mt-5 w-full"
                                    disabled={createOrderMutation.isPending || selectedItems.length === 0}
                                    onClick={() => createOrderMutation.mutate(selectedItems.map((item) => item.productId))}
                                >
                                    {createOrderMutation.isPending ? "Đang tạo đơn..." : "Tạo đơn hàng"}
                                </Button>
                                <Link
                                    to="/cart"
                                    className="mt-3 flex h-10 items-center justify-center gap-2 border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    <ArrowLeft className="size-4" />
                                    Quay lại giỏ hàng
                                </Link>
                            </aside>
                        </div>

                        {selectedItems.length === 0 && (
                            <div className="mt-5 border border-slate-200 bg-white px-6 py-10 text-center">
                                <ShoppingBag className="mx-auto size-10 text-slate-300" />
                                <p className="mt-3 text-sm text-slate-600">Chưa có sản phẩm nào được chọn.</p>
                                <Link
                                    to="/cart"
                                    className="mt-4 inline-flex h-9 items-center justify-center border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Quay lại giỏ hàng
                                </Link>
                            </div>
                        )}
                    </>
                )}
            </section>
        </main>
    );
}
