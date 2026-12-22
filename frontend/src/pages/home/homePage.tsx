import {
  SlidersHorizontal,
  ArrowDown,
  Shapes,
  LayoutGrid,
  Palette,
  Layers,
  Image,
  FilterX,
} from "lucide-react";
import Header from "@/components/layout/header";
import ProductCard from "@/components/products/productCard";
import { ProductImage } from "@/components/products/ProductImage";
import Pagination from "@/components/products/ProductPagination";
import { Skeleton } from "@/components/common/Feedback";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { useCart } from "@/hooks/useCart";
import { useList } from "@/hooks/useList";
import { useState } from "react";
import { Link } from "react-router-dom";
export function HomePage() {
  const { params, update, page, setPage, reset } = useList();
  const keyword = params.get("keyword") || undefined,
    categoryId = Number(params.get("categoryId")) || undefined;
  const sort = ["price,asc", "price,desc"].find((x) => x === params.get("sort")) || "createdAt,desc";
  const [error, setError] = useState("");
  const minPrice = params.has("minPrice") ? Number(params.get("minPrice")) : undefined;
  const maxPrice = params.has("maxPrice") ? Number(params.get("maxPrice")) : undefined;
  const result = useProducts({ keyword, categoryId, minPrice, maxPrice, page, size: 12, sort });
  const { data: categories } = useCategories({ page: 0, size: 50, status: "ACTIVE" });
  const { items } = useCart();
  const data = result.data,
    featured = data?.content.filter((p) => p.imageUrl).slice(0, 2);
  const home = !params.size;
  return (
    <>
      <Header />
      <main className="wrap space-y-7 pt-6">
        {home && (
          <section className="hero">
            <div>
              <h1 className="max-w-lg text-4xl leading-[1.15] font-bold lg:text-[46px]">
                Khám phá kho <br />
                <span className="text-primary">thiết kế sáng tạo</span>
              </h1>
              <p className="mt-3 mb-5 text-slate-600">Tìm mẫu thiết kế phù hợp cho từng ý tưởng của bạn.</p>
              <Button onClick={() => document.getElementById("catalog")?.scrollIntoView()}>
                Khám phá ngay <ArrowDown />
              </Button>
            </div>
            <div className="art">
              {featured?.length ? (
                featured.map((p) => (
                  <Link key={p.id} to={"/products/" + p.id}>
                    <ProductImage productId={p.id} imageUrl={p.imageUrl} alt={p.name} />
                  </Link>
                ))
              ) : (
                <>
                  <div />
                  <div className="grid place-items-center text-primary">
                    <Palette size={100} />
                  </div>
                </>
              )}
            </div>
          </section>
        )}
        <div className="categories flex gap-2 overflow-x-auto pb-1">
          <Button
            variant={!categoryId ? "default" : "outline"}
            onClick={() => update({ categoryId: undefined })}
          >
            <LayoutGrid />
            Tất cả
          </Button>
          {categories?.content.map((c, i) => {
            const Icon = [Shapes, Layers, Image, Palette][i % 4];
            return (
              <Button
                key={c.id}
                variant={categoryId === c.id ? "default" : "outline"}
                onClick={() => update({ categoryId: c.id })}
              >
                <Icon />
                {c.name}
              </Button>
            );
          })}
        </div>
        <section id="catalog" className="scroll-mt-36 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">
                {keyword
                  ? "Kết quả tìm kiếm cho “" + keyword + "”"
                  : home
                    ? "Sản phẩm mới nhất"
                    : "Tất cả sản phẩm"}
              </h2>
              {data && <p className="mt-1 text-sm text-slate-600">{data.totalElements} sản phẩm</p>}
            </div>
            <form
              key={params.toString()}
              className="catalog-filters flex max-w-full flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget),
                  min = String(fd.get("min")),
                  max = String(fd.get("max"));
                if (max && Number(min) > Number(max)) {
                  setError("Giá tối đa cần lớn hơn hoặc bằng giá tối thiểu.");
                  return;
                }
                setError("");
                update({ minPrice: min, maxPrice: max });
              }}
            >
              <PriceFields initialMin={minPrice} initialMax={maxPrice} />
              <Button variant="secondary" type="submit">
                Áp dụng
              </Button>
              <select
                aria-label="Sắp xếp"
                value={sort}
                onChange={(e) => update({ sort: e.target.value === "createdAt,desc" ? "" : e.target.value })}
              >
                <option value="createdAt,desc">Mới nhất</option>
                <option value="price,asc">Giá tăng dần</option>
                <option value="price,desc">Giá giảm dần</option>
              </select>
              {!home && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setError("");
                    reset();
                  }}
                >
                  <FilterX /> Xóa lọc
                </Button>
              )}
              {error && (
                <p className="basis-full text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
            </form>
          </div>
          {result.isLoading ? (
            <Skeleton />
          ) : result.isError ? (
            <div className="panel p-8 text-center">
              Không thể tải sản phẩm. <Button onClick={() => result.refetch()}>Thử lại</Button>
            </div>
          ) : !data?.content.length ? (
            <div className="panel p-12 text-center">
              Không tìm thấy sản phẩm.{" "}
              <Button variant="link" onClick={reset}>
                Xem tất cả
              </Button>
            </div>
          ) : (
            <div className="grid-products">
              {data.content.map((p) => (
                <ProductCard product={p} key={p.id} inCart={items.some((i) => i.productId === p.id)} />
              ))}
            </div>
          )}
          <Pagination currentPage={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} />
        </section>
      </main>
    </>
  );
}

function PriceFields({ initialMin, initialMax }: { initialMin?: number; initialMax?: number }) {
  const [min, setMin] = useState(String(initialMin ?? "")),
    [max, setMax] = useState(String(initialMax ?? "")),
    [open, show] = useState(false);
  const limit = Math.max(2000000, Number(max), Number(min));
  return (
    <>
      <Button
        variant="outline"
        type="button"
        size="icon"
        aria-expanded={open}
        aria-label="Điều chỉnh khoảng giá"
        onClick={() => show(!open)}
      >
        <SlidersHorizontal />
      </Button>
      <input
        className="w-28 flex-auto"
        type="number"
        min="0"
        name="min"
        aria-label="Giá từ"
        value={min}
        onChange={(e) => setMin(e.target.value)}
        placeholder="Giá từ (₫)"
      />
      <input
        className="w-28 flex-auto"
        type="number"
        min="0"
        name="max"
        aria-label="Giá đến"
        value={max}
        onChange={(e) => setMax(e.target.value)}
        placeholder="Đến (₫)"
      />
      {open && (
        <div className="panel order-last grid basis-full gap-3 p-4 text-sm sm:grid-cols-2">
          <label>
            Giá thấp nhất
            <input
              type="range"
              className="block w-full"
              min={0}
              max={limit}
              step={10000}
              value={Number(min)}
              onChange={(e) => setMin(String(Math.min(Number(e.target.value), max ? Number(max) : limit)))}
            />
          </label>
          <label>
            Giá cao nhất
            <input
              type="range"
              className="block w-full"
              min={0}
              max={limit}
              step={10000}
              value={max ? Number(max) : limit}
              onChange={(e) => setMax(String(Math.max(Number(e.target.value), Number(min))))}
            />
          </label>
        </div>
      )}
    </>
  );
}
