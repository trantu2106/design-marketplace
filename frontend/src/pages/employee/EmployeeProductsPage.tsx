import { money as formatPrice, apiError as getErrorMessage } from "@/lib/market";
import { moderation, selling } from "@/lib/status";
import { Filters, SelectFilter } from "@/components/common/ListTools";
import { formatFileSize, notify, mime } from "@/lib/market";
import { useLocation } from "react-router-dom";
import { Preview, Modal } from "@/components/common/Feedback";
import { Pages } from "@/components/common/ListTools";
import { Skeleton } from "@/components/common/Feedback";
import { useList } from "@/hooks/useList";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ProductImage } from "@/components/products/ProductImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCategories } from "@/services/categoryService";
import {
  changeProductStatus,
  createProduct,
  getEmployeeProductById,
  getEmployeeProducts,
  updateProduct,
} from "@/services/productService";
import type { ProductResponse, ProductStatus, ProductSubmission } from "@/types/product";

function ProductStatusLabel({ product }: { product: ProductResponse }) {
  const label =
    product.moderationStatus === "PENDING"
      ? "Chờ duyệt"
      : product.moderationStatus === "REJECTED"
        ? "Bị từ chối"
        : product.sellingStatus === "ON_SALE"
          ? "Đang bán"
          : "Đã duyệt";
  const style =
    product.moderationStatus === "PENDING"
      ? "bg-amber-50 text-amber-700"
      : product.moderationStatus === "REJECTED"
        ? "bg-red-50 text-red-700"
        : product.sellingStatus === "ON_SALE"
          ? "bg-green-50 text-green-700"
          : "bg-slate-100 text-slate-700";

  return <span className={`inline-flex px-2 py-1 text-xs font-medium ${style}`}>{label}</span>;
}

export function EmployeeProductsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { page, size, params } = useList();
  const [detail, view] = useState<ProductResponse>();
  const { search } = useLocation();
  const keyword = params.get("keyword") || undefined,
    moderationStatus = (params.get("moderationStatus") as ProductResponse["moderationStatus"]) || undefined;
  const productsQuery = useQuery({
    queryKey: ["employee-products", page, size, keyword, moderationStatus],
    queryFn: () => getEmployeeProducts({ page, size, keyword, moderationStatus }),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProductStatus }) => changeProductStatus(id, status),
    onSuccess: () => {
      notify("Đã cập nhật trạng thái bán");
      return queryClient.invalidateQueries({ queryKey: ["employee-products"] });
    },
  });

  const products = productsQuery.data;
  const statusError = statusMutation.error
    ? getErrorMessage(statusMutation.error, "Không thể thay đổi trạng thái sản phẩm.")
    : "";

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Sản phẩm của tôi</h1>
          <p className="mt-1 text-sm text-slate-500">Theo dõi trạng thái duyệt và trạng thái bán.</p>
        </div>
        <Button
          className="rounded-sm bg-sky-600 text-white hover:bg-sky-700"
          onClick={() => navigate("/employee/products/new")}
        >
          Đăng sản phẩm
        </Button>
      </header>
      <Filters placeholder="Tìm sản phẩm của tôi">
        <SelectFilter name="moderationStatus" label="Trạng thái duyệt" options={moderation} />
      </Filters>
      {detail && (
        <Modal title={detail.name} close={() => view(undefined)}>
          <Preview product={detail} />
          <p className="my-4 font-semibold">
            {detail.categoryName} · {formatPrice(detail.price)}
          </p>
          <p>{detail.description}</p>
          <p className="mt-3">
            {moderation[detail.moderationStatus]} · {selling[detail.sellingStatus]}
          </p>
          {detail.rejectionReason && <p>{detail.rejectionReason}</p>}
        </Modal>
      )}

      {statusError && (
        <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
          {statusError}
        </p>
      )}
      {productsQuery.isError && (
        <div className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
          <p>{getErrorMessage(productsQuery.error, "Không thể tải sản phẩm.")}</p>
          <button className="mt-2 font-semibold underline" onClick={() => void productsQuery.refetch()}>
            Thử lại
          </button>
        </div>
      )}
      {productsQuery.isLoading ? (
        <Skeleton />
      ) : productsQuery.data?.empty ? (
        <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Không tìm thấy sản phẩm phù hợp.
        </p>
      ) : products ? (
        <>
          <div className="overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">Ảnh</th>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3 text-right">Giá</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.content.map((product) => (
                  <tr key={product.id}>
                    <td className="px-4 py-3">
                      <ProductImage
                        productId={product.id}
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        className="size-14 object-contain"
                      />
                    </td>
                    <td className="max-w-72 px-4 py-3">
                      <button className="text-left font-semibold text-primary" onClick={() => view(product)}>
                        {product.name}
                      </button>
                      <p className="mt-1 text-xs text-slate-500">
                        {product.sourceAvailable ? "Đã có tệp thiết kế gốc" : "Chưa có tệp thiết kế gốc"}
                      </p>
                      {product.rejectionReason && (
                        <p className="mt-1 text-xs text-red-600">Lý do: {product.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{product.categoryName ?? "—"}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatPrice(product.price)}</td>
                    <td className="px-4 py-3">
                      <ProductStatusLabel product={product} />
                      <p className="mt-1 text-xs">{selling[product.sellingStatus]}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/employee/products/${product.id}/edit${search}`}
                        className="mr-3 text-xs font-medium text-sky-700 hover:text-sky-900"
                      >
                        Chỉnh sửa
                      </Link>
                      {product.moderationStatus === "APPROVED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={statusMutation.isPending}
                          onClick={() =>
                            statusMutation.mutate({
                              id: product.id,
                              status: product.sellingStatus === "ON_SALE" ? "STOPPED" : "ON_SALE",
                            })
                          }
                        >
                          {product.sellingStatus === "ON_SALE" ? "Tạm dừng" : "Bật bán"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pages data={products} />
        </>
      ) : null}
    </div>
  );
}

export function EmployeeProductSubmissionPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState("");
  const [source, setSource] = useState<File | null>(null);
  const sourceInputRef = useRef<HTMLInputElement>(null);
  const [sourceError, setSourceError] = useState("");
  const imagePreviewUrl = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);
  const categoriesQuery = useQuery({
    queryKey: ["active-categories-for-product-submission"],
    queryFn: () => getCategories({ status: "ACTIVE", page: 0, size: 100 }),
  });
  const createMutation = useMutation({
    mutationFn: ({
      request,
      imageFile,
      sourceFile,
    }: {
      request: ProductSubmission;
      imageFile: File;
      sourceFile: File;
    }) => createProduct(request, imageFile, sourceFile),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employee-products"] });
      notify("Đã gửi sản phẩm để kiểm duyệt");
      navigate("/employee/products" + window.location.search);
    },
  });

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedImage = event.target.files?.[0] ?? null;
    if (!selectedImage) {
      setImage(null);
      setImageError("");
      return;
    }
    if (!["image/jpeg", "image/png"].includes(selectedImage.type)) {
      setImage(null);
      setImageError("Chỉ chấp nhận ảnh JPG hoặc PNG.");
      event.target.value = "";
      return;
    }
    if (selectedImage.size > 5 * 1024 * 1024) {
      setImage(null);
      setImageError("Ảnh không được vượt quá 5 MB.");
      event.target.value = "";
      return;
    }
    setImage(selectedImage);
    setImageError("");
  };

  const handleSourceChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedSource = event.target.files?.[0] ?? null;
    if (!selectedSource) {
      setSource(null);
      setSourceError("");
      return;
    }
    const extension = selectedSource.name.split(".").pop()?.toLowerCase();
    if (!["psd", "ai", "eps", "pdf", "svg", "zip"].includes(extension ?? "")) {
      setSource(null);
      setSourceError("Chỉ chấp nhận file PSD, AI, EPS, PDF, SVG hoặc ZIP.");
      event.target.value = "";
      return;
    }
    if (selectedSource.size > 100 * 1024 * 1024) {
      setSource(null);
      setSourceError("Tệp thiết kế gốc không được vượt quá 100 MB.");
      event.target.value = "";
      return;
    }
    setSource(selectedSource);
    setSourceError("");
  };

  const clearImageSelection = () => {
    setImage(null);
    setImageError("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const clearSourceSelection = () => {
    setSource(null);
    setSourceError("");
    if (sourceInputRef.current) sourceInputRef.current.value = "";
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!image) {
      setImageError("Vui lòng chọn ảnh sản phẩm.");
      return;
    }
    if (!source) {
      setSourceError("Vui lòng chọn tệp thiết kế gốc sản phẩm.");
      return;
    }
    createMutation.mutate({
      request: {
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        categoryId: Number(categoryId),
      },
      imageFile: image,
      sourceFile: source,
    });
  };

  const submissionError = createMutation.error
    ? getErrorMessage(createMutation.error, "Không thể gửi sản phẩm.")
    : "";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5">
        <h1 className="text-xl font-bold text-slate-900">Đăng sản phẩm</h1>
        <p className="mt-1 text-sm text-slate-500">
          Sản phẩm sẽ ở trạng thái chờ duyệt trước khi được phép bán.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Thông tin cơ bản</h2>
        <label className="block text-sm font-medium text-slate-700">
          Tên sản phẩm
          <Input
            required
            maxLength={150}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 rounded-none"
            placeholder="Nhập tên sản phẩm"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Danh mục
          <select
            required
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="mt-1 h-10 w-full border border-slate-300 bg-white px-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            disabled={categoriesQuery.isLoading || categoriesQuery.isError}
          >
            <option value="">{categoriesQuery.isLoading ? "Đang tải danh mục..." : "Chọn danh mục"}</option>
            {categoriesQuery.data?.content.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        {categoriesQuery.isError && (
          <p className="text-sm text-red-700" role="alert">
            {getErrorMessage(categoriesQuery.error, "Không thể tải danh mục.")}
          </p>
        )}
        {!categoriesQuery.isLoading && !categoriesQuery.isError && categoriesQuery.data?.empty && (
          <p className="text-sm text-amber-700" role="status">
            Chưa có danh mục đang hoạt động.
          </p>
        )}

        <label className="block text-sm font-medium text-slate-700">
          Giá bán (VNĐ)
          <Input
            required
            type="number"
            min="1"
            step="1"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            className="mt-1 rounded-none"
            placeholder="Nhập giá"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Mô tả
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={255}
            rows={5}
            className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            placeholder="Mô tả sản phẩm (tối đa 255 ký tự)"
          />
        </label>

        <div>
          <h2 className="mb-4 border-t pt-6 text-lg font-semibold">Ảnh và tệp thiết kế</h2>
          <p className="block text-sm font-medium text-slate-700">
            Ảnh sản phẩm <span className="text-red-600">*</span>
          </p>
          <input
            id="product-image"
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png"
            required
            onChange={handleImageChange}
            className="peer sr-only"
          />
          <label
            htmlFor="product-image"
            className="mt-2 block cursor-pointer rounded-xl border-2 border-dashed bg-slate-50 p-5 text-center text-sm text-sky-700 hover:border-primary peer-focus-visible:ring-2"
          >
            {image ? "Thay đổi" : "Chọn"} ảnh xem trước
          </label>
          <p className="mt-1 text-xs text-slate-500">JPG hoặc PNG, tối đa 5 MB.</p>
          {imageError && (
            <p className="mt-1 text-sm text-red-700" role="alert">
              {imageError}
            </p>
          )}
          {imagePreviewUrl && (
            <div className="mt-3 flex flex-wrap items-start gap-3">
              <img
                src={imagePreviewUrl}
                alt="Xem trước ảnh sản phẩm"
                className="max-h-64 rounded-xl max-w-full border border-slate-200 object-contain"
              />
              <Button type="button" variant="outline" size="sm" onClick={clearImageSelection}>
                Xóa ảnh
              </Button>
            </div>
          )}
        </div>

        <div>
          <p className="block text-sm font-medium text-slate-700">
            Tệp thiết kế gốc <span className="text-red-600">*</span>
          </p>
          <input
            id="product-source"
            ref={sourceInputRef}
            type="file"
            accept=".psd,.ai,.eps,.pdf,.svg,.zip"
            required
            onChange={handleSourceChange}
            className="peer sr-only"
          />
          <label
            htmlFor="product-source"
            className="mt-2 block cursor-pointer rounded-xl border-2 border-dashed bg-slate-50 p-5 text-center text-sm text-sky-700 hover:border-primary peer-focus-visible:ring-2"
          >
            {source ? "Thay đổi" : "Chọn"} tệp thiết kế gốc
          </label>
          <p className="mt-1 text-xs text-slate-500">
            PSD, AI, EPS, PDF, SVG hoặc ZIP; tối đa 100 MB. Tệp sẽ được giữ riêng tư.
          </p>
          {source && (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="text-xs text-slate-600">
                {source.name} · {formatFileSize(source.size)} ·{" "}
                {source.name.split(".").pop()?.toUpperCase() || mime(source.type)}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={clearSourceSelection}>
                Xóa tệp
              </Button>
            </div>
          )}
          {sourceError && (
            <p className="mt-1 text-sm text-red-700" role="alert">
              {sourceError}
            </p>
          )}
        </div>

        {submissionError && (
          <p className="text-sm text-red-700" role="alert">
            {submissionError}
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-2">
          <Button
            type="submit"
            disabled={
              createMutation.isPending || categoriesQuery.isError || !categoriesQuery.data?.content.length
            }
            className="rounded-sm bg-sky-600 text-white hover:bg-sky-700"
          >
            {createMutation.isPending ? "Đang gửi..." : "Gửi kiểm duyệt"}
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate("/employee/products")}>
            Hủy
          </Button>
        </div>
      </form>
    </div>
  );
}

export function EmployeeProductEditPage() {
  const { search } = useLocation();
  const { id: idParam } = useParams();
  const id = Number(idParam);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ProductSubmission | null>(null);
  const productQuery = useQuery({
    queryKey: ["employee-product", id],
    queryFn: () => getEmployeeProductById(id),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
  const categoriesQuery = useQuery({
    queryKey: ["active-categories-for-product-submission"],
    queryFn: () => getCategories({ status: "ACTIVE", page: 0, size: 100 }),
  });
  const product = productQuery.data;
  const initialDraft = product
    ? {
        name: product.name,
        description: product.description ?? "",
        price: product.price,
        categoryId: product.categoryId,
      }
    : null;
  const currentDraft = draft ?? initialDraft;
  const updateMutation = useMutation({
    mutationFn: (request: ProductSubmission) => updateProduct(id, request),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employee-products"] });
      await queryClient.invalidateQueries({ queryKey: ["employee-product", id] });
      notify("Đã gửi sản phẩm để kiểm duyệt");
      navigate("/employee/products" + window.location.search);
    },
  });

  if (!Number.isSafeInteger(id) || id < 1) {
    return (
      <p className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">
        Mã sản phẩm không hợp lệ.
      </p>
    );
  }

  const updateDraft = <K extends keyof ProductSubmission>(key: K, value: ProductSubmission[K]) => {
    if (!currentDraft) return;
    setDraft((current) => ({ ...(current ?? currentDraft), [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (currentDraft) updateMutation.mutate(currentDraft);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5">
        <h1 className="text-xl font-bold text-slate-900">Chỉnh sửa sản phẩm</h1>
        <p className="mt-1 text-sm text-slate-500">
          Nếu sản phẩm đã được duyệt hoặc bị từ chối, thay đổi sẽ gửi lại sản phẩm để duyệt.
        </p>
      </div>
      {productQuery.isLoading && (
        <p className="border border-slate-200 bg-white p-5 text-sm text-slate-500" role="status">
          Đang tải sản phẩm...
        </p>
      )}
      {productQuery.isError && (
        <p className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">
          {getErrorMessage(productQuery.error, "Không thể tải sản phẩm.")}
        </p>
      )}
      {product && currentDraft && (
        <form onSubmit={handleSubmit} className="space-y-4 border border-slate-200 bg-white p-5 sm:p-6">
          <label className="block text-sm font-medium text-slate-700">
            Tên sản phẩm
            <Input
              required
              maxLength={150}
              value={currentDraft.name}
              onChange={(event) => updateDraft("name", event.target.value)}
              className="mt-1 rounded-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Danh mục
            <select
              required
              value={currentDraft.categoryId}
              onChange={(event) => updateDraft("categoryId", Number(event.target.value))}
              className="mt-1 h-10 w-full border border-slate-300 bg-white px-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            >
              <option value={product.categoryId}>{product.categoryName ?? "Danh mục hiện tại"}</option>
              {categoriesQuery.data?.content
                .filter((category) => category.id !== product.categoryId)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </label>
          {categoriesQuery.isError && (
            <p className="text-sm text-red-700" role="alert">
              {getErrorMessage(categoriesQuery.error, "Không thể tải danh mục.")}
            </p>
          )}

          <label className="block text-sm font-medium text-slate-700">
            Giá bán (VNĐ)
            <Input
              required
              type="number"
              min="1"
              step="1"
              value={currentDraft.price}
              onChange={(event) => updateDraft("price", Number(event.target.value))}
              className="mt-1 rounded-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Mô tả
            <textarea
              value={currentDraft.description}
              onChange={(event) => updateDraft("description", event.target.value)}
              maxLength={255}
              rows={5}
              className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
            />
          </label>

          {updateMutation.error && (
            <p className="text-sm text-red-700" role="alert">
              {getErrorMessage(updateMutation.error, "Không thể cập nhật sản phẩm.")}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="submit"
              disabled={updateMutation.isPending || categoriesQuery.isLoading}
              className="rounded-sm bg-sky-600 text-white hover:bg-sky-700"
            >
              {updateMutation.isPending ? "Đang lưu..." : "Lưu và gửi duyệt"}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate("/employee/products" + search)}>
              Hủy
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
