import axios from "axios";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, PackageCheck, Star } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { getMyOrders, type Order, type OrderStatus } from "@/services/orderService";
import { getProductSourceDownload } from "@/services/productService";
import { getMyReview, upsertProductReview } from "@/services/reviewService";

function formatPrice(value: number) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(value);
}

function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : new Intl.DateTimeFormat("vi-VN", {
            dateStyle: "medium",
            timeStyle: "short",
        }).format(date);
}

function getErrorMessage(error: unknown) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? "Không thể tải lịch sử mua hàng.";
    }
    return error instanceof Error ? error.message : "Không thể tải lịch sử mua hàng.";
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
    PENDING_PAYMENT: "Chờ thanh toán",
    PAID: "Đã thanh toán",
    CANCELLED: "Đã hủy",
};

function OrderStatusBadge({ status }: { status: OrderStatus }) {
    const appearance = status === "PAID"
        ? "bg-green-50 text-green-700"
        : status === "CANCELLED"
            ? "bg-red-50 text-red-700"
            : "bg-amber-50 text-amber-800";
    return (
        <span className={`inline-flex px-2 py-1 text-xs font-medium ${appearance}`}>
            {ORDER_STATUS_LABELS[status]}
        </span>
    );
}

function OrderCard({
    order,
    onDownloadSource,
    isDownloading,
}: {
    order: Order;
    onDownloadSource: (productId: number) => void;
    isDownloading: (productId: number) => boolean;
}) {
    const navigate = useNavigate();
    const [reviewProductId, setReviewProductId] = useState<number | null>(null);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [reviewMessage, setReviewMessage] = useState("");
    const reviewMutation = useMutation({
        mutationFn: ({ productId, value }: {
            productId: number;
            value: { rating: number; comment: string };
        }) => upsertProductReview(productId, value),
        onSuccess: () => {
            setReviewMessage("Cảm ơn bạn đã gửi đánh giá.");
        },
        onError: (error: unknown) => {
            setReviewMessage(
                axios.isAxiosError<{ message?: string }>(error)
                    ? error.response?.data?.message ?? "Không thể gửi đánh giá."
                    : error instanceof Error ? error.message : "Không thể gửi đánh giá.",
            );
        },
    });

    const openReview = async (productId: number) => {
        setReviewProductId(productId);
        setReviewMessage("");
        try {
            const existing = await getMyReview(productId);
            setRating(existing?.rating ?? 5);
            setComment(existing?.comment ?? "");
        } catch {
            setRating(5);
            setComment("");
        }
    };

    return (
        <article className="border border-slate-200 bg-white p-4 sm:p-5">
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                    <p className="font-semibold text-slate-900">{order.orderCode}</p>
                    <p className="mt-1 text-xs text-slate-500">Đặt ngày {formatDate(order.createdAt)}</p>
                </div>
                <OrderStatusBadge status={order.status} />
            </header>

            <ul className="divide-y divide-slate-100">
                {order.items.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div>
                            <p className="text-sm font-medium text-slate-800">{item.productName}</p>
                            <p className="mt-1 text-xs text-slate-500">{formatPrice(item.unitPrice)}</p>
                        </div>
                        {order.status === "PAID" && (
                            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                                {item.sourceAvailable ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isDownloading(item.productId)}
                                        onClick={() => onDownloadSource(item.productId)}
                                    >
                                        <Download className="size-4" aria-hidden="true" />
                                        {isDownloading(item.productId) ? "Đang tải..." : "Tải source"}
                                    </Button>
                                ) : (
                                    <span className="text-xs text-slate-500">Chưa có file source</span>
                                )}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => void openReview(item.productId)}
                                >
                                    <Star className="size-4" aria-hidden="true" />
                                    Đánh giá
                                </Button>
                            </div>
                        )}
                    </li>
                ))}
            </ul>

            {reviewProductId !== null && (
                <section className="mt-4 border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h2 className="font-semibold text-slate-900">Đánh giá sản phẩm</h2>
                            <p className="mt-1 text-xs text-slate-500">
                                {order.items.find((item) => item.productId === reviewProductId)?.productName}
                            </p>
                        </div>
                        <button
                            type="button"
                            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                            onClick={() => setReviewProductId(null)}
                        >
                            Đóng
                        </button>
                    </div>

                    <div className="mt-3 flex items-center gap-1" aria-label="Chọn số sao">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                type="button"
                                key={star}
                                className="p-0.5"
                                onClick={() => setRating(star)}
                                aria-label={`${star} sao`}
                            >
                                <Star
                                    className={`size-6 ${
                                        star <= rating
                                            ? "fill-amber-400 text-amber-400"
                                            : "text-slate-300"
                                    }`}
                                    aria-hidden="true"
                                />
                            </button>
                        ))}
                    </div>

                    <label className="mt-3 block text-sm font-medium text-slate-700" htmlFor={`review-comment-${reviewProductId}`}>
                        Nhận xét
                    </label>
                    <textarea
                        id={`review-comment-${reviewProductId}`}
                        value={comment}
                        maxLength={255}
                        rows={3}
                        onChange={(event) => setComment(event.target.value)}
                        className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-600"
                        placeholder="Chia sẻ trải nghiệm của bạn..."
                    />

                    {reviewMessage && (
                        <p className="mt-2 text-sm text-slate-700" role="status">
                            {reviewMessage}
                        </p>
                    )}

                    <div className="mt-3 flex justify-end">
                        <Button
                            type="button"
                            disabled={reviewMutation.isPending}
                            onClick={() => reviewMutation.mutate({
                                productId: reviewProductId,
                                value: { rating, comment: comment.trim() },
                            })}
                        >
                            {reviewMutation.isPending ? "Đang gửi..." : "Gửi đánh giá"}
                        </Button>
                    </div>
                </section>
            )}

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="text-sm text-slate-600">
                    Tổng cộng <strong className="text-base text-slate-900">{formatPrice(order.totalAmount)}</strong>
                </span>
                {order.status === "PENDING_PAYMENT" && (
                    <Button type="button" onClick={() => navigate(`/payment/${order.id}`)}>
                        Thanh toán demo
                    </Button>
                )}
            </footer>
        </article>
    );
}

export function OrderHistoryPage() {
    const [page, setPage] = useState(0);
    const navigate = useNavigate();
    const ordersQuery = useQuery({
        queryKey: ["my-orders", page],
        queryFn: () => getMyOrders({ page, size: 10 }),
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

    const downloadError = sourceDownloadMutation.error
        ? axios.isAxiosError(sourceDownloadMutation.error)
            ? "Không thể tải file source. Vui lòng thử lại."
            : sourceDownloadMutation.error.message
        : "";

    return (
        <main className="min-h-screen bg-slate-50">
            <Header onSearch={() => navigate("/")} onSelectCategory={() => navigate("/")} />
            <section className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
                <header>
                    <h1 className="text-2xl font-bold text-slate-900">Lịch sử mua hàng</h1>
                    <p className="mt-1 text-sm text-slate-500">Theo dõi trạng thái đơn hàng và tải file sau khi thanh toán.</p>
                </header>

                {ordersQuery.isError ? (
                    <div className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">
                        <p>{getErrorMessage(ordersQuery.error)}</p>
                        <button
                            type="button"
                            className="mt-2 font-semibold underline"
                            onClick={() => void ordersQuery.refetch()}
                        >
                            Thử lại
                        </button>
                    </div>
                ) : ordersQuery.isLoading ? (
                    <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">
                        Đang tải đơn hàng...
                    </p>
                ) : ordersQuery.data?.empty ? (
                    <div className="border border-slate-200 bg-white px-6 py-12 text-center">
                        <PackageCheck className="mx-auto size-10 text-slate-300" aria-hidden="true" />
                        <p className="mt-3 font-semibold text-slate-800">Bạn chưa có đơn hàng</p>
                        <p className="mt-1 text-sm text-slate-500">Các đơn đã tạo sẽ xuất hiện tại đây.</p>
                        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-sky-700 hover:text-sky-900">
                            Khám phá sản phẩm
                        </Link>
                    </div>
                ) : ordersQuery.data ? (
                    <>
                        {downloadError && (
                            <p className="border border-red-200 bg-white p-3 text-sm text-red-700" role="alert">
                                {downloadError}
                            </p>
                        )}
                        <div className="space-y-4">
                            {ordersQuery.data.content.map((order) => (
                                <OrderCard
                                    key={order.id}
                                    order={order}
                                    onDownloadSource={(productId) => sourceDownloadMutation.mutate(productId)}
                                    isDownloading={(productId) => sourceDownloadMutation.isPending
                                        && sourceDownloadMutation.variables === productId}
                                />
                            ))}
                        </div>
                        <div className="flex items-center justify-between text-sm text-slate-600">
                            <span>
                                Trang {page + 1} / {Math.max(ordersQuery.data.totalPages, 1)}
                                {" · "}{ordersQuery.data.totalElements} đơn hàng
                            </span>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={ordersQuery.data.first}
                                    onClick={() => setPage((current) => current - 1)}
                                >
                                    Trước
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={ordersQuery.data.last}
                                    onClick={() => setPage((current) => current + 1)}
                                >
                                    Sau
                                </Button>
                            </div>
                        </div>
                    </>
                ) : null}
            </section>
        </main>
    );
}
