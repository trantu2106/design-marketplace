import axios from "axios";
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

const formatPrice = (price: number) =>
    new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(price);

function getErrorMessage(error: unknown, fallback: string) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? fallback;
    }
    return error instanceof Error ? error.message : fallback;
}

function ProductStatusLabel({ product }: { product: ProductResponse }) {
    const label = product.moderationStatus === "PENDING"
        ? "Chờ duyệt"
        : product.moderationStatus === "REJECTED"
            ? "Bị từ chối"
            : product.sellingStatus === "ON_SALE"
                ? "Đang bán"
                : "Đã duyệt";
    const style = product.moderationStatus === "PENDING"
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
    const [page, setPage] = useState(0);
    const productsQuery = useQuery({
        queryKey: ["employee-products", page],
        queryFn: () => getEmployeeProducts({ page, size: 10 }),
    });
    const statusMutation = useMutation({
        mutationFn: ({ id, status }: { id: number; status: ProductStatus }) =>
            changeProductStatus(id, status),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["employee-products"] }),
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
                <Button className="rounded-sm bg-sky-600 text-white hover:bg-sky-700" onClick={() => navigate("/employee/products/new")}>
                    Đăng sản phẩm
                </Button>
            </header>

            {statusError && <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{statusError}</p>}
            {productsQuery.isError && (
                <div className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                    <p>{getErrorMessage(productsQuery.error, "Không thể tải sản phẩm.")}</p>
                    <button className="mt-2 font-semibold underline" onClick={() => void productsQuery.refetch()}>
                        Thử lại
                    </button>
                </div>
            )}
            {productsQuery.isLoading ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">Đang tải sản phẩm...</p>
            ) : productsQuery.data?.empty ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">
                    Bạn chưa đăng sản phẩm nào.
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
                                                className="size-14 object-cover"
                                            />
                                        </td>
                                        <td className="max-w-72 px-4 py-3">
                                            <p className="truncate font-medium text-slate-800">{product.name}</p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {product.sourceAvailable ? "Đã có file source" : "Chưa có file source"}
                                            </p>
                                            {product.rejectionReason && (
                                                <p className="mt-1 text-xs text-red-600">Lý do: {product.rejectionReason}</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">{product.categoryName ?? "—"}</td>
                                        <td className="px-4 py-3 text-right text-slate-700">{formatPrice(product.price)}</td>
                                        <td className="px-4 py-3"><ProductStatusLabel product={product} /></td>
                                        <td className="px-4 py-3">
                                            <Link
                                                to={`/employee/products/${product.id}/edit`}
                                                className="mr-3 text-xs font-medium text-sky-700 hover:text-sky-900"
                                            >
                                                Chỉnh sửa
                                            </Link>
                                            {product.moderationStatus === "APPROVED" && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={statusMutation.isPending}
                                                    onClick={() => statusMutation.mutate({
                                                        id: product.id,
                                                        status: product.sellingStatus === "ON_SALE" ? "STOPPED" : "ON_SALE",
                                                    })}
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
                    <div className="flex items-center justify-between text-sm text-slate-600">
                        <span>Trang {page + 1} / {Math.max(products.totalPages, 1)}</span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" disabled={products.first} onClick={() => setPage((current) => current - 1)}>
                                Trước
                            </Button>
                            <Button variant="outline" size="sm" disabled={products.last} onClick={() => setPage((current) => current + 1)}>
                                Sau
                            </Button>
                        </div>
                    </div>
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
    const imagePreviewUrl = useMemo(
        () => image ? URL.createObjectURL(image) : null,
        [image]
    );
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
        mutationFn: ({ request, imageFile, sourceFile }: {
            request: ProductSubmission;
            imageFile: File;
            sourceFile: File;
        }) => createProduct(request, imageFile, sourceFile),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["employee-products"] });
            navigate("/employee/products");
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
            setSourceError("File source không được vượt quá 100 MB.");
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
            setSourceError("Vui lòng chọn file source sản phẩm.");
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
                        <option value="">
                            {categoriesQuery.isLoading ? "Đang tải danh mục..." : "Chọn danh mục"}
                        </option>
                        {categoriesQuery.data?.content.map((category) => (
                            <option key={category.id} value={category.id}>{category.name}</option>
                        ))}
                    </select>
                </label>
                {categoriesQuery.isError && (
                    <p className="text-sm text-red-700" role="alert">
                        {getErrorMessage(categoriesQuery.error, "Không thể tải danh mục.")}
                    </p>
                )}
                {!categoriesQuery.isLoading && !categoriesQuery.isError && categoriesQuery.data?.empty && (
                    <p className="text-sm text-amber-700" role="status">Chưa có danh mục đang hoạt động.</p>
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
                    <label htmlFor="product-image" className="block text-sm font-medium text-slate-700">
                        Ảnh sản phẩm <span className="text-red-600">*</span>
                    </label>
                    <input
                        id="product-image"
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png"
                        required
                        onChange={handleImageChange}
                        className="mt-1 block w-full border border-slate-300 bg-white p-2 text-sm file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700"
                    />
                    <p className="mt-1 text-xs text-slate-500">JPG hoặc PNG, tối đa 5 MB.</p>
                    {imageError && <p className="mt-1 text-sm text-red-700" role="alert">{imageError}</p>}
                    {imagePreviewUrl && (
                        <div className="mt-3 flex flex-wrap items-start gap-3">
                            <img
                                src={imagePreviewUrl}
                                alt="Xem trước ảnh sản phẩm"
                                className="max-h-64 max-w-full border border-slate-200 object-contain"
                            />
                            <Button type="button" variant="outline" size="sm" onClick={clearImageSelection}>
                                Xóa ảnh
                            </Button>
                        </div>
                    )}
                </div>

                <div>
                    <label htmlFor="product-source" className="block text-sm font-medium text-slate-700">
                        File source <span className="text-red-600">*</span>
                    </label>
                    <input
                        id="product-source"
                        ref={sourceInputRef}
                        type="file"
                        accept=".psd,.ai,.eps,.pdf,.svg,.zip"
                        required
                        onChange={handleSourceChange}
                        className="mt-1 block w-full border border-slate-300 bg-white p-2 text-sm file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700"
                    />
                    <p className="mt-1 text-xs text-slate-500">
                        PSD, AI, EPS, PDF, SVG hoặc ZIP; tối đa 100 MB. File sẽ được giữ riêng tư.
                    </p>
                    {source && (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                            <p className="text-xs text-slate-600">
                                Đã chọn: {source.name}
                            </p>
                            <Button type="button" variant="outline" size="sm" onClick={clearSourceSelection}>
                                Xóa file
                            </Button>
                        </div>
                    )}
                    {sourceError && <p className="mt-1 text-sm text-red-700" role="alert">{sourceError}</p>}
                </div>

                {submissionError && <p className="text-sm text-red-700" role="alert">{submissionError}</p>}
                <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                        type="submit"
                        disabled={createMutation.isPending || categoriesQuery.isError || !categoriesQuery.data?.content.length}
                        className="rounded-sm bg-sky-600 text-white hover:bg-sky-700"
                    >
                        {createMutation.isPending ? "Đang gửi..." : "Gửi duyệt"}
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
            navigate("/employee/products");
        },
    });

    if (!Number.isSafeInteger(id) || id < 1) {
        return <p className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">Mã sản phẩm không hợp lệ.</p>;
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
            {productQuery.isLoading && <p className="border border-slate-200 bg-white p-5 text-sm text-slate-500" role="status">Đang tải sản phẩm...</p>}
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
                            <option value={product.categoryId}>
                                {product.categoryName ?? "Danh mục hiện tại"}
                            </option>
                            {categoriesQuery.data?.content
                                .filter((category) => category.id !== product.categoryId)
                                .map((category) => (
                                <option key={category.id} value={category.id}>{category.name}</option>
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
                        <Button type="submit" disabled={updateMutation.isPending || categoriesQuery.isLoading} className="rounded-sm bg-sky-600 text-white hover:bg-sky-700">
                            {updateMutation.isPending ? "Đang lưu..." : "Lưu và gửi duyệt"}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => navigate("/employee/products")}>Hủy</Button>
                    </div>
                </form>
            )}
        </div>
    );
}
