import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getEmployeeReviews, type EmployeeReview } from "@/services/reviewService";

function getErrorMessage(error: unknown) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? "Không thể tải đánh giá.";
    }
    return error instanceof Error ? error.message : "Không thể tải đánh giá.";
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

export function EmployeeReviewsPage() {
    const [page, setPage] = useState(0);
    const reviewsQuery = useQuery({
        queryKey: ["employee-reviews", page],
        queryFn: () => getEmployeeReviews({ page, size: 10 }),
    });
    const reviewsByOrder = new Map<number, EmployeeReview[]>();
    reviewsQuery.data?.content.forEach((review) => {
        const orderReviews = reviewsByOrder.get(review.orderId) ?? [];
        orderReviews.push(review);
        reviewsByOrder.set(review.orderId, orderReviews);
    });

    return (
        <div className="space-y-5">
            <header>
                <h1 className="text-xl font-bold text-slate-900">Quản lý đánh giá</h1>
                <p className="mt-1 text-sm text-slate-500">
                    Đánh giá của khách hàng dành cho sản phẩm bạn đăng bán.
                </p>
            </header>

            {reviewsQuery.isError ? (
                <div className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                    <p>{getErrorMessage(reviewsQuery.error)}</p>
                    <button type="button" className="mt-2 font-semibold underline" onClick={() => void reviewsQuery.refetch()}>
                        Thử lại
                    </button>
                </div>
            ) : reviewsQuery.isLoading ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">
                    Đang tải đánh giá...
                </p>
            ) : reviewsQuery.data?.empty ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">
                    Sản phẩm của bạn chưa có đánh giá.
                </p>
            ) : reviewsQuery.data ? (
                <>
                    <div className="space-y-4">
                        {[...reviewsByOrder.entries()].map(([orderId, reviews]) => {
                            const firstReview = reviews[0];
                            return (
                                <section key={orderId} className="border border-slate-200 bg-white">
                                    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
                                        <h2 className="font-semibold text-slate-900">
                                            Đơn hàng {firstReview.orderCode}
                                        </h2>
                                        <time className="text-xs text-slate-500" dateTime={firstReview.orderCreatedAt}>
                                            {formatDate(firstReview.orderCreatedAt)}
                                        </time>
                                    </header>
                                    <div className="divide-y divide-slate-100 px-4">
                                        {reviews.map((review) => (
                                            <article key={review.id} className="py-4 first:pt-4">
                                                <div className="flex flex-wrap items-start justify-between gap-3">
                                                    <div>
                                                        <h3 className="font-medium text-slate-900">{review.productName}</h3>
                                                        <p className="mt-1 text-sm text-slate-600">
                                                            Người mua: {review.customerName}
                                                        </p>
                                                    </div>
                                                    <time className="text-xs text-slate-500" dateTime={review.createdAt}>
                                                        Đánh giá ngày {formatDate(review.createdAt)}
                                                    </time>
                                                </div>
                                                <div className="mt-3 flex items-center gap-0.5" aria-label={`${review.rating} trên 5 sao`}>
                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                        <Star
                                                            key={star}
                                                            className={`size-4 ${
                                                                star <= review.rating
                                                                    ? "fill-amber-400 text-amber-400"
                                                                    : "text-slate-300"
                                                            }`}
                                                            aria-hidden="true"
                                                        />
                                                    ))}
                                                    <span className="ml-1 text-xs text-slate-500">{review.rating}/5</span>
                                                </div>
                                                {review.comment && (
                                                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">
                                                        {review.comment}
                                                    </p>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                    <div className="flex items-center justify-between text-sm text-slate-600">
                        <span>
                            Trang {page + 1} / {Math.max(reviewsQuery.data.totalPages, 1)}
                            {" · "}{reviewsQuery.data.totalElements} đánh giá
                        </span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" disabled={reviewsQuery.data.first} onClick={() => setPage((value) => value - 1)}>
                                Trước
                            </Button>
                            <Button variant="outline" size="sm" disabled={reviewsQuery.data.last} onClick={() => setPage((value) => value + 1)}>
                                Sau
                            </Button>
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    );
}
