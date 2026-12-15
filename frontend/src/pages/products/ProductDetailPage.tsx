import { useQuery } from "@tanstack/react-query";
import {
    ArrowLeft,
    ShoppingCart,
    Star,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Header from "@/components/layout/header";
import ProductCard from "@/components/products/productCard";
import { ProductImage } from "@/components/products/ProductImage";
import { Button } from "@/components/ui/button";
import { addToCart } from "@/services/cartService";
import { getProductById, getProducts } from "@/services/productService";
import type { ProductResponse } from "@/types/product";
import { getProductReviews, type ProductReview } from "@/services/reviewService";

type DetailTab = "description" | "reviews" | "related";

const formatPrice = (price: number) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);

const formatReviewDate = (value: string) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date);
};

function formatFileSize(value: number | null) {
    if (value === null || !Number.isFinite(value) || value < 0) return "Chưa có thông tin";
    if (value < 1000) return `${value} B`;

    const units = ["KB", "MB", "GB", "TB"];
    let size = value;
    let unitIndex = -1;
    do {
        size /= 1000;
        unitIndex += 1;
    } while (size >= 1000 && unitIndex < units.length - 1);

    return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(size)} ${units[unitIndex]}`;
}

function ProductDetailLoading() {
    return (
        <div className="mx-auto max-w-[1440px] animate-pulse px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 h-4 w-56 bg-slate-200" />
            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-[1.05fr_1.1fr_290px]">
                <div className="aspect-square bg-slate-200" />
                <div className="space-y-4">
                    <div className="h-8 w-3/4 bg-slate-200" />
                    <div className="h-4 w-1/2 bg-slate-200" />
                    <div className="h-28 bg-slate-200" />
                </div>
                <div className="h-72 bg-slate-200" />
            </div>
        </div>
    );
}

export function ProductDetailPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { id } = useParams();
    const productId = Number(id);
    const hasValidId = Number.isSafeInteger(productId) && productId > 0;
    const [activeTab, setActiveTab] = useState<DetailTab>(
        searchParams.get("tab") === "reviews" ? "reviews" : "description",
    );
    const [actionMessage, setActionMessage] = useState("");

    const {
        data: product,
        isLoading,
        isError,
    } = useQuery({
        queryKey: ["product", productId],
        queryFn: () => getProductById(productId),
        enabled: hasValidId,
    });

    const relatedQuery = useQuery({
        queryKey: ["products", "detail-related", product?.categoryId],
        queryFn: () => getProducts({
            categoryId: product?.categoryId,
            moderationStatus: "APPROVED",
            sellingStatus: "ON_SALE",
            size: 8,
            page: 0,
        }),
        enabled: activeTab === "related" && Boolean(product),
    });

    const reviewsQuery = useQuery({
        queryKey: ["product-reviews", productId],
        queryFn: () => getProductReviews(productId),
        enabled: activeTab === "reviews" && hasValidId,
    });

    const handlePurchaseAction = async (
        action: "cart" | "buy",
        product: ProductResponse,
    ) => {
        try {
            await addToCart(product.id);
            if (action === "buy") {
                navigate("/cart");
                return;
            }
            setActionMessage("Đã thêm sản phẩm vào giỏ hàng.");
        } catch (error) {
            setActionMessage(error instanceof Error ? error.message : "Không thể thêm vào giỏ hàng.");
        }
    };

    return (
        <main className="min-h-screen bg-slate-50">
            <Header
                onSearch={() => navigate("/")}
                onSelectCategory={() => navigate("/")}
            />

            {isLoading ? (
                <ProductDetailLoading />
            ) : !hasValidId || isError || !product ? (
                <section className="mx-auto max-w-[1440px] px-4 py-16 text-center sm:px-6 lg:px-8">
                    <h1 className="text-xl font-semibold text-slate-900">
                        Không tìm thấy sản phẩm
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">
                        Sản phẩm có thể đã bị xóa hoặc hiện không khả dụng.
                    </p>
                    <Button className="mt-6" onClick={() => navigate("/")}>
                        Quay lại danh sách
                    </Button>
                </section>
            ) : (
                <ProductDetailContent
                    product={product}
                    activeTab={activeTab}
                    actionMessage={actionMessage}
                    relatedProducts={relatedQuery.data?.content.filter((item) => item.id !== product.id) ?? []}
                    isRelatedLoading={relatedQuery.isLoading}
                    reviews={reviewsQuery.data?.content ?? []}
                    reviewsLoading={reviewsQuery.isLoading}
                    reviewsError={reviewsQuery.isError}
                    onRetryReviews={() => void reviewsQuery.refetch()}
                    onTabSelect={setActiveTab}
                    onAction={handlePurchaseAction}
                />
            )}
        </main>
    );
}

interface ProductDetailContentProps {
    product: Awaited<ReturnType<typeof getProductById>>;
    activeTab: DetailTab;
    actionMessage: string;
    relatedProducts: Awaited<ReturnType<typeof getProducts>>["content"];
    isRelatedLoading: boolean;
    reviews: ProductReview[];
    reviewsLoading: boolean;
    reviewsError: boolean;
    onRetryReviews: () => void;
    onTabSelect: (tab: DetailTab) => void;
    onAction: (action: "cart" | "buy", product: ProductResponse) => void;
}

function ProductDetailContent({
    product,
    activeTab,
    actionMessage,
    relatedProducts,
    isRelatedLoading,
    reviews,
    reviewsLoading,
    reviewsError,
    onRetryReviews,
    onTabSelect,
    onAction,
}: ProductDetailContentProps) {
    return (
        <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <nav className="mb-5 flex items-center gap-2 text-sm text-slate-500" aria-label="Đường dẫn">
                <Link to="/" className="hover:text-sky-700">Sản phẩm</Link>
                <span aria-hidden="true">/</span>
                <span className="line-clamp-1 text-slate-700">{product.name}</span>
            </nav>

            <div className="grid items-start gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.1fr)_290px]">
                <section className="min-w-0" aria-label="Ảnh sản phẩm">
                    <div className="flex aspect-square items-center justify-center overflow-hidden border border-slate-200 bg-white p-2 sm:p-4">
                        <ProductImage
                            productId={product.id}
                            imageUrl={product.imageUrl}
                            alt={`Ảnh sản phẩm ${product.name}`}
                            className="h-full w-full object-contain"
                        />
                    </div>
                </section>

                <section className="min-w-0">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-sky-700">
                        {product.categoryName ?? `Danh mục ${product.categoryId}`}
                    </p>
                    <h1 className="text-2xl font-bold leading-tight text-slate-950 sm:text-3xl">
                        {product.name}
                    </h1>

                    <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
                        <DetailInfo label="Danh mục">
                            {product.categoryName ?? `Danh mục ${product.categoryId}`}
                        </DetailInfo>
                    </div>

                    <div className="mt-6 border-t border-slate-200 pt-5">
                        <h2 className="mb-2 font-semibold text-slate-900">Mô tả ngắn</h2>
                        <p className="whitespace-pre-line text-sm leading-6 text-slate-600">
                            {product.description || "Chưa có mô tả."}
                        </p>
                    </div>
                </section>

                <aside className="border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 xl:col-span-1">
                    <p className="text-2xl font-bold text-sky-700">{formatPrice(product.price)}</p>
                    <div className="mt-4 space-y-2">
                        <Button
                            className="h-11 w-full rounded-sm bg-sky-600 font-semibold text-white hover:bg-sky-700"
                            onClick={() => onAction("cart", product)}
                        >
                            <ShoppingCart className="mr-2 size-4" />
                            Thêm vào giỏ hàng
                        </Button>
                        <Button
                            variant="outline"
                            className="h-11 w-full rounded-sm border-sky-600 font-semibold text-sky-700 hover:bg-sky-50"
                            onClick={() => onAction("buy", product)}
                        >
                            Mua ngay
                        </Button>
                    </div>
                    {actionMessage && (
                        <p className="mt-3 border border-sky-100 bg-sky-50 p-2 text-xs leading-5 text-sky-800" role="status">
                            {actionMessage}
                        </p>
                    )}
                </aside>
            </div>

            <section className="mt-8 border border-slate-200 bg-white">
                <div className="flex overflow-x-auto border-b border-slate-200">
                    <DetailTabButton active={activeTab === "description"} onClick={() => onTabSelect("description")}>
                        Mô tả chi tiết
                    </DetailTabButton>
                    <DetailTabButton active={activeTab === "reviews"} onClick={() => onTabSelect("reviews")}>
                        Đánh giá
                    </DetailTabButton>
                    <DetailTabButton active={activeTab === "related"} onClick={() => onTabSelect("related")}>
                        Sản phẩm liên quan
                    </DetailTabButton>
                </div>

                <div className="min-h-44 p-5 sm:p-7">
                    {activeTab === "description" && (
                        <div className="max-w-3xl">
                            <h2 className="font-semibold text-slate-900">Nội dung chi tiết về sản phẩm</h2>
                            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
                                {product.description || "Chưa có mô tả."}
                            </p>
                            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                                <h3 className="font-semibold text-slate-900">Thông tin file tải về</h3>
                                <DetailInfo label="Dung lượng">
                                    {product.sourceAvailable
                                        ? formatFileSize(product.sourceFileSizeBytes)
                                        : "Chưa có file source"}
                                </DetailInfo>
                                <DetailInfo label="Loại file">
                                    {product.sourceAvailable
                                        ? product.sourceMimeType || "Chưa có thông tin"
                                        : "Chưa có file source"}
                                </DetailInfo>
                            </div>
                        </div>
                    )}

                    {activeTab === "reviews" && (
                        reviewsLoading ? (
                            <p className="py-8 text-center text-sm text-slate-500">Đang tải đánh giá...</p>
                        ) : reviewsError ? (
                            <div className="py-8 text-center text-sm text-red-700" role="alert">
                                Không thể tải đánh giá.
                                <button type="button" className="ml-2 font-semibold underline" onClick={onRetryReviews}>
                                    Thử lại
                                </button>
                            </div>
                        ) : reviews.length === 0 ? (
                            <p className="py-8 text-center text-sm text-slate-500">
                                Sản phẩm chưa có đánh giá.
                            </p>
                        ) : (
                            <div className="max-w-3xl divide-y divide-slate-100">
                                {reviews.map((review) => (
                                    <article key={review.id} className="py-4 first:pt-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="font-semibold text-slate-900">{review.customerName}</p>
                                            <time className="text-xs text-slate-500" dateTime={review.createdAt}>
                                                {formatReviewDate(review.createdAt)}
                                            </time>
                                        </div>
                                        <div className="mt-2 flex items-center gap-0.5" aria-label={`${review.rating} trên 5 sao`}>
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
                                        </div>
                                        {review.comment && (
                                            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                                                {review.comment}
                                            </p>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )
                    )}

                    {activeTab === "related" && (
                        isRelatedLoading ? (
                            <p className="py-8 text-center text-sm text-slate-500">Đang tải sản phẩm...</p>
                        ) : relatedProducts.length > 0 ? (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {relatedProducts.slice(0, 4).map((relatedProduct) => (
                                    <ProductCard key={relatedProduct.id} product={relatedProduct} />
                                ))}
                            </div>
                        ) : (
                            <p className="py-8 text-center text-sm text-slate-500">
                                Chưa có sản phẩm liên quan trong danh mục này.
                            </p>
                        )
                    )}
                </div>
            </section>

            <Link to="/" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-sky-700">
                <ArrowLeft className="size-4" />
                Quay lại danh sách
            </Link>
        </div>
    );
}

function DetailInfo({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3 text-sm sm:grid-cols-[125px_minmax(0,1fr)]">
            <span className="text-slate-500">{label}</span>
            <span className="min-w-0 text-slate-800">{children}</span>
        </div>
    );
}

function DetailTabButton({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                active
                    ? "border-sky-600 bg-sky-50 text-sky-800"
                    : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
            onClick={onClick}
            aria-pressed={active}
        >
            {children}
        </button>
    );
}
