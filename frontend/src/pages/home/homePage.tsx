import { useState, type FormEvent } from "react";
import Header from "@/components/layout/header";
import ProductCard from "@/components/products/productCard";
import ProductPagination from "@/components/products/ProductPagination";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/hooks/useProducts";

const MAX_PRICE_LIMIT = 2_000_000;
const PRICE_STEP = 10_000;
const formatPrice = (price: number) =>
    `${new Intl.NumberFormat("vi-VN").format(price)} ₫`;

export function HomePage() {
    const [currentPage, setCurrentPage] = useState(0);
    const [keyword, setKeyword] = useState("");
    const [categoryId, setCategoryId] = useState<number | undefined>(undefined);
    const [minPriceDraft, setMinPriceDraft] = useState(0);
    const [maxPriceDraft, setMaxPriceDraft] = useState(MAX_PRICE_LIMIT);
    const [minPrice, setMinPrice] = useState<number | undefined>(undefined);
    const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);
    const [priceError, setPriceError] = useState("");
    const {
        data: products,
        isLoading,
        isError,
        refetch,
    } = useProducts({
        page: currentPage,
        size: 12,
        keyword: keyword || undefined,
        categoryId: categoryId,
        minPrice,
        maxPrice,
        sellingStatus: "ON_SALE",
        moderationStatus: "APPROVED",
    });

    const applyPriceFilter = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (minPriceDraft > maxPriceDraft) {
            setPriceError("Giá tối thiểu không được lớn hơn giá tối đa.");
            return;
        }

        setPriceError("");
        setMinPrice(minPriceDraft === 0 ? undefined : minPriceDraft);
        setMaxPrice(maxPriceDraft === MAX_PRICE_LIMIT ? undefined : maxPriceDraft);
        setCurrentPage(0);
    };

    const clearPriceFilter = () => {
        setMinPriceDraft(0);
        setMaxPriceDraft(MAX_PRICE_LIMIT);
        setMinPrice(undefined);
        setMaxPrice(undefined);
        setPriceError("");
        setCurrentPage(0);
    };

    return (
        <main>
            <Header onSearch={(keyword) => {
                setKeyword(keyword);
                setCurrentPage(0);
            }} onSelectCategory={(categoryId) => {
                setCategoryId(categoryId);
                setCurrentPage(0);
            }} />
            <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
                <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                        Sản phẩm
                    </h1>
                    <form
                        className="grid w-full grid-cols-2 gap-3 sm:w-auto sm:grid-cols-[16rem_auto] sm:items-end"
                        onSubmit={applyPriceFilter}
                        aria-label="Lọc sản phẩm theo giá"
                    >
                        <div className="col-span-2 sm:col-span-1">
                            <div className="flex justify-between text-sm font-medium text-slate-700">
                                <span>Khoảng giá</span>
                                <span>
                                    {formatPrice(minPriceDraft)} – {formatPrice(maxPriceDraft)}
                                    {maxPriceDraft === MAX_PRICE_LIMIT ? "+" : ""}
                                </span>
                            </div>
                            <div className="relative mt-2 h-6">
                                <div
                                    className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-slate-200"
                                    aria-hidden="true"
                                />
                                <div
                                    className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-sky-600"
                                    style={{
                                        left: `${(minPriceDraft / MAX_PRICE_LIMIT) * 100}%`,
                                        width: `${((maxPriceDraft - minPriceDraft) / MAX_PRICE_LIMIT) * 100}%`,
                                    }}
                                    aria-hidden="true"
                                />
                                <input
                                    className="price-range-input price-range-min"
                                    type="range"
                                    min="0"
                                    max={maxPriceDraft}
                                    step={PRICE_STEP}
                                    value={minPriceDraft}
                                    onChange={(event) => {
                                        setMinPriceDraft(Number(event.target.value));
                                        setPriceError("");
                                    }}
                                    aria-label="Giá thấp nhất"
                                    aria-valuetext={formatPrice(minPriceDraft)}
                                    aria-invalid={Boolean(priceError)}
                                    aria-describedby={priceError ? "price-filter-error" : undefined}
                                />
                                <input
                                    className="price-range-input price-range-max"
                                    type="range"
                                    min={minPriceDraft}
                                    max={MAX_PRICE_LIMIT}
                                    step={PRICE_STEP}
                                    value={maxPriceDraft}
                                    onChange={(event) => {
                                        setMaxPriceDraft(Number(event.target.value));
                                        setPriceError("");
                                    }}
                                    aria-label="Giá cao nhất"
                                    aria-valuetext={
                                        maxPriceDraft === MAX_PRICE_LIMIT
                                            ? `${formatPrice(maxPriceDraft)} trở lên`
                                            : formatPrice(maxPriceDraft)
                                    }
                                    aria-invalid={Boolean(priceError)}
                                    aria-describedby={priceError ? "price-filter-error" : undefined}
                                />
                            </div>
                            <div className="flex justify-between text-xs text-slate-500">
                                <span>0 ₫</span>
                                <span>{formatPrice(MAX_PRICE_LIMIT)}+</span>
                            </div>
                        </div>
                        <div className="col-span-2 flex gap-2 sm:col-span-1">
                            <Button
                                type="submit"
                                className="bg-sky-600 text-white shadow-sm hover:bg-sky-700 hover:shadow-md"
                            >
                                Áp dụng
                            </Button>
                            <Button type="button" variant="outline" onClick={clearPriceFilter}>
                                Xóa lọc
                            </Button>
                        </div>
                        {priceError && (
                            <p
                                id="price-filter-error"
                                className="col-span-2 text-sm text-red-600 sm:col-span-2"
                                role="alert"
                            >
                                {priceError}
                            </p>
                        )}
                    </form>
                </div>

                {isLoading && (
                    <p className="py-10 text-center text-sm text-slate-500" role="status">
                        Đang tải sản phẩm...
                    </p>
                )}

                {isError && (
                    <div className="py-10 text-center" role="alert">
                        <p className="text-sm text-red-600">
                            Không thể tải danh sách sản phẩm.
                        </p>
                        <button
                            type="button"
                            className="mt-2 text-sm font-semibold text-sky-700 underline"
                            onClick={() => void refetch()}
                        >
                            Thử lại
                        </button>
                    </div>
                )}

                {!isLoading && !isError && products?.content.length === 0 && (
                    <p className="py-10 text-center text-sm text-slate-500">
                        Chưa có sản phẩm nào.
                    </p>
                )}

                {products && products.content.length > 0 && (
                    <>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {products.content.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                        <ProductPagination
                            currentPage={currentPage}
                            totalPages={products.totalPages}
                            onPageChange={setCurrentPage}
                        />
                    </>
                )}
            </section>
        </main>
    );
}