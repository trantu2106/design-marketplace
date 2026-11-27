import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, CreditCard, Download } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { getProductSourceDownload } from "@/services/productService";
import { getOrder, payOrderDemo } from "@/services/orderService";

function formatPrice(price: number) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);
}

function getErrorMessage(error: unknown) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? "Không thể xử lý thanh toán demo.";
    }
    return error instanceof Error ? error.message : "Không thể xử lý thanh toán demo.";
}

export function DemoPaymentPage() {
    const { id } = useParams();
    const orderId = Number(id);
    const queryClient = useQueryClient();
    const orderQuery = useQuery({
        queryKey: ["order", orderId],
        queryFn: () => getOrder(orderId),
        enabled: Number.isSafeInteger(orderId) && orderId > 0,
    });
    const paymentMutation = useMutation({
        mutationFn: () => payOrderDemo(orderId),
        onSuccess: async (order) => {
            queryClient.setQueryData(["order", orderId], order);
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["order", orderId] }),
                queryClient.invalidateQueries({ queryKey: ["admin-orders"] }),
                queryClient.invalidateQueries({ queryKey: ["admin-report"] }),
            ]);
        },
    });
    const sourceDownloadMutation = useMutation({
        mutationFn: (productId: number) => getProductSourceDownload(productId),
        onSuccess: (source, productId) => {
            const objectUrl = URL.createObjectURL(source.blob);
            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = source.fileName || `product-${productId}-source`;
            document.body.append(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        },
    });

    const order = orderQuery.data;
    const isPaid = order?.status === "PAID";
    const isCancelled = order?.status === "CANCELLED";

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-10">
            <section className="mx-auto max-w-xl border border-slate-200 bg-white p-6 sm:p-8">
                <h1 className="text-xl font-bold text-slate-900">Thanh toán đơn hàng</h1>

                {orderQuery.isLoading ? (
                    <p className="mt-5 text-sm text-slate-500" role="status">Đang tải đơn hàng...</p>
                ) : orderQuery.isError || !order ? (
                    <p className="mt-5 text-sm text-red-700" role="alert">
                        {orderQuery.error
                            ? getErrorMessage(orderQuery.error)
                            : "Mã đơn hàng không hợp lệ."}
                    </p>
                ) : (
                    <>
                        <div className="mt-5 border-b border-slate-100 pb-4 text-sm">
                            <p className="text-slate-500">Mã đơn</p>
                            <p className="mt-1 font-semibold text-slate-900">{order.orderCode}</p>
                            <p className="mt-4 text-slate-500">Tổng thanh toán</p>
                            <p className="mt-1 text-2xl font-bold text-sky-700">{formatPrice(order.totalAmount)}</p>
                        </div>

                        {isPaid ? (
                            <div className="mt-5 border border-green-200 bg-green-50 p-4" role="status">
                                <div className="flex items-center gap-2 font-semibold text-green-800">
                                    <CheckCircle2 className="size-5" aria-hidden="true" />
                                    Thanh toán demo thành công
                                </div>
                                <p className="mt-2 text-sm text-green-800">
                                    Đơn hàng đã được cập nhật thành đã thanh toán. Đây là giao dịch mô phỏng, không thu tiền thật.
                                </p>
                                <h2 className="mt-5 font-semibold text-slate-900">File source của đơn hàng</h2>
                                <ul className="mt-2 divide-y divide-green-100">
                                    {order.items.map((item) => (
                                        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                                            <span className="text-sm text-slate-700">{item.productName}</span>
                                            {item.sourceAvailable ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={sourceDownloadMutation.isPending}
                                                    onClick={() => sourceDownloadMutation.mutate(item.productId)}
                                                >
                                                    <Download className="size-4" aria-hidden="true" />
                                                    {sourceDownloadMutation.isPending
                                                        && sourceDownloadMutation.variables === item.productId
                                                        ? "Đang tải..."
                                                        : "Tải file source"}
                                                </Button>
                                            ) : (
                                                <span className="text-xs text-slate-500">Chưa có file source</span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                                {sourceDownloadMutation.isError && (
                                    <p className="mt-2 text-sm text-red-700" role="alert">
                                        {getErrorMessage(sourceDownloadMutation.error)}
                                    </p>
                                )}
                            </div>
                        ) : isCancelled ? (
                            <div className="mt-5 border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
                                Đơn hàng đã bị hủy nên không thể thanh toán.
                            </div>
                        ) : (
                            <>
                                <div className="mt-5 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
                                    <div className="flex items-center gap-2 font-semibold">
                                        <CircleAlert className="size-5" aria-hidden="true" />
                                        Trạng thái: Chưa thanh toán
                                    </div>
                                    <p className="mt-2">
                                        Đơn chưa thành công. Bấm nút bên dưới để mô phỏng thanh toán thành công.
                                    </p>
                                </div>
                                {paymentMutation.isError && (
                                    <p className="mt-4 text-sm text-red-700" role="alert">
                                        {getErrorMessage(paymentMutation.error)}
                                    </p>
                                )}
                                <Button
                                    className="mt-5 w-full"
                                    disabled={paymentMutation.isPending}
                                    onClick={() => paymentMutation.mutate()}
                                >
                                    <CreditCard className="size-4" aria-hidden="true" />
                                    {paymentMutation.isPending ? "Đang xử lý..." : "Thanh toán demo"}
                                </Button>
                            </>
                        )}
                        <Link
                            to="/"
                            className="mt-4 flex h-10 items-center justify-center border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Tiếp tục mua sắm
                        </Link>
                    </>
                )}
            </section>
        </main>
    );
}
