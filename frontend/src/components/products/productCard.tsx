import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { ShoppingCart, Check } from "lucide-react";
import { ProductImage } from "./ProductImage";
import { Button } from "@/components/ui/button";
import { addToCart } from "@/services/cartService";
import { money, notify } from "@/lib/market";
import type { ProductResponse } from "@/types/product";
export default function ProductCard({
  product,
  inCart = false,
}: {
  product: ProductResponse;
  inCart?: boolean;
}) {
  const navigate = useNavigate(),
    location = useLocation();
  const add = useMutation({
    mutationFn: () => addToCart(product.id),
    onSuccess: () => notify("Đã thêm vào giỏ hàng"),
  });
  const link = {
    to: "/products/" + product.id,
    state: { store: location.pathname === "/" ? location.search : location.state?.store },
  };
  return (
    <article className="panel flex min-w-0 flex-col overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <Link {...link} className="relative block aspect-[3/2] shrink-0 bg-slate-100">
        <ProductImage
          productId={product.id}
          imageUrl={product.imageUrl}
          alt={product.name}
          className="absolute inset-0 size-full object-contain"
        />
      </Link>
      <div className="flex flex-1 flex-col items-start gap-2 p-5">
        <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700">
          {product.categoryName || "Danh mục " + product.categoryId}
        </span>
        <h3 className="line-clamp-2 text-[17px] font-semibold hover:text-primary">
          <Link {...link}>{product.name}</Link>
        </h3>
        <p className="mb-2 line-clamp-2 text-sm leading-6 text-slate-600">{product.description}</p>
        <div className="mt-auto flex w-full items-center justify-between gap-2 border-t pt-4">
          <strong className="text-xl text-sky-700">{money(product.price)}</strong>
          <Button
            size="icon"
            aria-label={inCart ? "Xem giỏ hàng" : "Thêm " + product.name + " vào giỏ hàng"}
            disabled={add.isPending}
            onClick={() =>
              !localStorage.getItem("accessToken")
                ? navigate("/auth", { state: { product: product.id } })
                : inCart
                  ? navigate("/cart")
                  : add.mutate()
            }
          >
            {add.isPending ? "…" : inCart ? <Check /> : <ShoppingCart />}
          </Button>
        </div>
      </div>
    </article>
  );
}
