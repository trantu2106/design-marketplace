import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ImageOff } from "lucide-react";
import { getProductImage } from "@/services/productService";

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Không thể đọc ảnh sản phẩm."));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("Không thể đọc ảnh sản phẩm."));
    reader.readAsDataURL(blob);
  });
}

export function ProductImage({
  productId,
  imageUrl,
  alt,
  className = "",
}: {
  productId: number;
  imageUrl: string | null | undefined;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<number>();
  const imageQuery = useQuery({
    queryKey: ["product-image-data-url", productId],
    queryFn: async () => readBlobAsDataUrl(await getProductImage(productId)),
    enabled: Boolean(imageUrl),
    retry: false,
    staleTime: Infinity,
  });

  if (failed === productId || !imageQuery.data) {
    return (
      <div
        role="img"
        aria-label={imageQuery.isError ? `${alt} (không tải được)` : `${alt} (chưa có ảnh)`}
        className={`grid place-items-center border border-slate-200 bg-slate-50 text-slate-400 ${className}`}
      >
        <ImageOff className="size-5" />
      </div>
    );
  }

  return (
    <img
      loading="lazy"
      decoding="async"
      onError={() => setFailed(productId)}
      src={imageQuery.data}
      alt={alt}
      className={"bg-slate-100 object-contain " + className}
    />
  );
}
