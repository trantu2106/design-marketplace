
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/products/ProductImage";
import type { ProductResponse } from "@/types/product";

interface ProductCardProps {
    product: ProductResponse;
}

export default function ProductCard({ product }: ProductCardProps) {
    return (
        <Link
            to={`/products/${product.id}`}
            className="block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-sky-500/40"
            aria-label={`Xem chi tiết ${product.name}`}
        >
            <Card className="group h-full overflow-hidden border-slate-200 transition-shadow hover:shadow-lg">
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                    <ProductImage
                        productId={product.id}
                        imageUrl={product.imageUrl}
                        alt={`Ảnh xem trước ${product.name}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                </div>

                <CardContent className="space-y-3 p-4">
                    <Badge variant="secondary">
                        {product.categoryName ?? `Danh mục ${product.categoryId}`}
                    </Badge>

                    <h3 className="line-clamp-2 font-semibold text-slate-800">
                        {product.name}
                    </h3>

                    <p className="line-clamp-2 text-sm text-slate-500">
                        {product.description || "Chưa có mô tả"}
                    </p>

                    <p className="text-lg font-bold text-slate-900">
                        {new Intl.NumberFormat("vi-VN", {
                            style: "currency",
                            currency: "VND",
                        }).format(product.price)}
                    </p>
                </CardContent>
            </Card>
        </Link>
    );
}
