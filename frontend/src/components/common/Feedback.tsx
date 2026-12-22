import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle, AlertCircle, X, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/products/ProductImage";
import type { ProductResponse } from "@/types/product";
export function Toast() {
  const [item, set] = useState<{ message: string; error: boolean }>();
  useEffect(() => {
    let id: number;
    function show(e: Event) {
      set((e as CustomEvent).detail);
      clearTimeout(id);
      id = window.setTimeout(() => set(undefined), 4000);
    }
    window.addEventListener("market-toast", show);
    return () => {
      window.removeEventListener("market-toast", show);
      clearTimeout(id);
    };
  }, []);
  return item ? (
    <div
      role="status"
      className="panel fixed bottom-5 left-1/2 z-[120] flex w-max max-w-[94vw] -translate-x-1/2 items-center gap-3 p-4 text-sm shadow-lg"
    >
      {item.error ? (
        <AlertCircle className="shrink-0 text-red-600" />
      ) : (
        <CheckCircle className="shrink-0 text-green-700" />
      )}
      {item.message}
      <button aria-label="Đóng thông báo" onClick={() => set(undefined)}>
        <X size={18} />
      </button>
    </div>
  ) : null;
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={wide ? "w-[min(94vw,960px)]" : ""}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" aria-label="Đóng" onClick={close}>
            <X />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Preview({ product }: { product: ProductResponse }) {
  const [open, set] = useState(false);
  const image = (
    <ProductImage
      productId={product.id}
      imageUrl={product.imageUrl}
      alt={product.name}
      className="size-full max-h-[70vh] rounded-xl object-contain"
    />
  );
  return (
    <>
      <button
        type="button"
        disabled={!product.imageUrl}
        aria-label="Phóng to ảnh"
        className="relative block aspect-[4/3] w-full cursor-zoom-in rounded-xl bg-slate-100"
        onClick={() => set(true)}
      >
        <span className="absolute inset-0">{image}</span>
        {product.imageUrl && (
          <ZoomIn className="absolute right-3 bottom-3 size-10 rounded-full bg-white p-2 text-sky-700 shadow-sm" />
        )}
      </button>
      {open && (
        <Modal title={product.name} close={() => set(false)} wide>
          {image}
        </Modal>
      )}
    </>
  );
}
export function Skeleton() {
  return (
    <div className="grid animate-pulse gap-3 py-5" role="status" aria-label="Đang tải">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-16 rounded-xl bg-slate-200" />
      ))}
    </div>
  );
}
