import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ProductImage } from "@/components/products/ProductImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    approveAdminProduct,
    getAdminProductById,
    getAdminProducts,
    getPendingAdminProducts,
    getProductSource,
    rejectAdminProduct,
} from "@/services/productService";
import type { ModerationStatus, ProductResponse } from "@/types/product";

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

function ModerationBadge({ status }: { status: ModerationStatus }) {
    const appearance = {
        PENDING: "bg-amber-50 text-amber-700",
        APPROVED: "bg-green-50 text-green-700",
        REJECTED: "bg-red-50 text-red-700",
    }[status];
    const label = {
        PENDING: "Chờ duyệt",
        APPROVED: "Đã duyệt",
        REJECTED: "Từ chối",
    }[status];

    return <span className={`inline-flex px-2 py-1 text-xs font-medium ${appearance}`}>{label}</span>;
}

function ProductTable({ products }: { products: ProductResponse[] }) {
    return (
        <div className="overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                            <th className="px-4 py-3">Ảnh</th>
                        <th className="px-4 py-3">Sản phẩm</th>
                        <th className="px-4 py-3">Người đăng</th>
                        <th className="px-4 py-3 text-right">Giá</th>
                        <th className="px-4 py-3">Trạng thái</th>
                        <th className="px-4 py-3">Chi tiết</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {products.map((product) => (
                        <tr key={product.id}>
                            <td className="px-4 py-3">
                                <ProductImage
                                    productId={product.id}
                                    imageUrl={product.imageUrl}
                                    alt={product.name}
                                    className="size-14 object-cover"
                                />
                            </td>
                            <td className="px-4 py-3">
                                <p className="font-medium text-slate-800">{product.name}</p>
                                <p className="mt-1 text-xs text-slate-500">{product.categoryName ?? "Chưa phân loại"}</p>
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                                #{product.employeeId}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-700">{formatPrice(product.price)}</td>
                            <td className="px-4 py-3"><ModerationBadge status={product.moderationStatus} /></td>
                            <td className="px-4 py-3">
                                <Link
                                    to={`/admin/products/${product.id}`}
                                    className="font-medium text-sky-700 hover:text-sky-900"
                                >
                                    Xem chi tiết
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function AdminPendingProductsPage() {
    const [page, setPage] = useState(0);
    const pendingQuery = useQuery({
        queryKey: ["admin-pending-products", page],
        queryFn: () => getPendingAdminProducts({ page, size: 10 }),
    });

    return (
        <div className="space-y-5">
            <header>
                <h1 className="text-xl font-bold text-slate-900">Sản phẩm chờ duyệt</h1>
                <p className="mt-1 text-sm text-slate-500">Kiểm tra nội dung sản phẩm nhân viên gửi lên.</p>
            </header>
            {pendingQuery.isError && (
                <p className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                    {getErrorMessage(pendingQuery.error, "Không thể tải sản phẩm chờ duyệt.")}
                    <button className="ml-2 font-semibold underline" onClick={() => void pendingQuery.refetch()}>Thử lại</button>
                </p>
            )}
            {pendingQuery.isLoading ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">Đang tải...</p>
            ) : pendingQuery.data?.empty ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">Không có sản phẩm nào đang chờ duyệt.</p>
            ) : pendingQuery.data ? (
                <>
                    <ProductTable products={pendingQuery.data.content} />
                    <Pagination
                        page={page}
                        totalPages={pendingQuery.data.totalPages}
                        first={pendingQuery.data.first}
                        last={pendingQuery.data.last}
                        onChange={setPage}
                    />
                </>
            ) : null}
        </div>
    );
}

export function AdminAllProductsPage() {
    const [page, setPage] = useState(0);
    const [moderationStatus, setModerationStatus] = useState<ModerationStatus | "">("");
    const productsQuery = useQuery({
        queryKey: ["admin-products", page, moderationStatus],
        queryFn: () => getAdminProducts({
            page,
            size: 10,
            moderationStatus: moderationStatus || undefined,
        }),
    });

    return (
        <div className="space-y-5">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Quản lý sản phẩm</h1>
                    <p className="mt-1 text-sm text-slate-500">Xem và lọc sản phẩm theo trạng thái kiểm duyệt.</p>
                </div>
                <label className="text-sm text-slate-600">
                    Trạng thái
                    <select
                        value={moderationStatus}
                        onChange={(event) => {
                            setModerationStatus(event.target.value as ModerationStatus | "");
                            setPage(0);
                        }}
                        className="ml-2 h-10 border border-slate-300 bg-white px-3"
                    >
                        <option value="">Tất cả</option>
                        <option value="PENDING">Chờ duyệt</option>
                        <option value="APPROVED">Đã duyệt</option>
                        <option value="REJECTED">Từ chối</option>
                    </select>
                </label>
            </header>
            {productsQuery.isError && (
                <p className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                    {getErrorMessage(productsQuery.error, "Không thể tải danh sách sản phẩm.")}
                    <button className="ml-2 font-semibold underline" onClick={() => void productsQuery.refetch()}>Thử lại</button>
                </p>
            )}
            {productsQuery.isLoading ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">Đang tải...</p>
            ) : productsQuery.data?.empty ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">Không tìm thấy sản phẩm.</p>
            ) : productsQuery.data ? (
                <>
                    <ProductTable products={productsQuery.data.content} />
                    <Pagination
                        page={page}
                        totalPages={productsQuery.data.totalPages}
                        first={productsQuery.data.first}
                        last={productsQuery.data.last}
                        onChange={setPage}
                    />
                </>
            ) : null}
        </div>
    );
}

export function AdminProductDetailPage() {
    const { id: idParam } = useParams();
    const id = Number(idParam);
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [rejectionReason, setRejectionReason] = useState("");
    const productQuery = useQuery({
        queryKey: ["admin-product", id],
        queryFn: () => getAdminProductById(id),
        enabled: Number.isSafeInteger(id) && id > 0,
    });
    const moderateProduct = useMutation({
        mutationFn: async (decision: "approve" | "reject") => {
            if (decision === "approve") return approveAdminProduct(id);
            return rejectAdminProduct(id, rejectionReason.trim());
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["admin-product", id] }),
                queryClient.invalidateQueries({ queryKey: ["admin-products"] }),
                queryClient.invalidateQueries({ queryKey: ["admin-pending-products"] }),
            ]);
        },
    });
    const sourceDownload = useMutation({
        mutationFn: () => getProductSource(id),
        onSuccess: (source) => {
            const objectUrl = URL.createObjectURL(source);
            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = `product-${id}-source`;
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
        },
    });
    const product = productQuery.data;
    const actionError = moderateProduct.error
        ? getErrorMessage(moderateProduct.error, "Không thể cập nhật trạng thái kiểm duyệt.")
        : "";
    const sourceError = sourceDownload.error
        ? getErrorMessage(sourceDownload.error, "Không thể tải file source.")
        : "";

    if (!Number.isSafeInteger(id) || id < 1) {
        return <p className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">Mã sản phẩm không hợp lệ.</p>;
    }

    return (
        <div className="mx-auto max-w-4xl space-y-5">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Chi tiết sản phẩm</h1>
                    <p className="mt-1 text-sm text-slate-500">Thông tin gửi kiểm duyệt từ nhân viên.</p>
                </div>
                <Button variant="outline" onClick={() => navigate(-1)}>Quay lại</Button>
            </div>
            {productQuery.isLoading && <p className="border border-slate-200 bg-white p-5 text-sm text-slate-500" role="status">Đang tải...</p>}
            {productQuery.isError && (
                <p className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">
                    {getErrorMessage(productQuery.error, "Không thể tải chi tiết sản phẩm.")}
                </p>
            )}
            {product && (
                <section className="space-y-5 border border-slate-200 bg-white p-5 sm:p-7">
                    <ProductImage
                        productId={product.id}
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        className="aspect-video w-full max-w-2xl bg-slate-50 object-contain"
                    />
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                        <div>
                            <p className="text-xs text-slate-500">Sản phẩm #{product.id}</p>
                            <h2 className="mt-1 text-lg font-bold text-slate-900">{product.name}</h2>
                        </div>
                        <ModerationBadge status={product.moderationStatus} />
                    </div>
                    <dl className="grid gap-4 sm:grid-cols-2">
                        <Detail label="Danh mục" value={product.categoryName ?? "—"} />
                        <Detail label="Giá" value={formatPrice(product.price)} />
                        <Detail label="Mã nhân viên" value={`#${product.employeeId}`} />
                        <Detail label="Trạng thái bán" value={product.sellingStatus} />
                    </dl>
                    <div>
                        <h3 className="text-sm font-semibold text-slate-800">Mô tả</h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{product.description || "Không có mô tả."}</p>
                    </div>
                    <div className="border-t border-slate-200 pt-4">
                        <h3 className="text-sm font-semibold text-slate-800">File source</h3>
                        {product.sourceAvailable ? (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="mt-2"
                                    disabled={sourceDownload.isPending}
                                    onClick={() => sourceDownload.mutate()}
                                >
                                    {sourceDownload.isPending ? "Đang tải..." : "Tải file source để kiểm tra"}
                                </Button>
                                {sourceError && <p className="mt-2 text-sm text-red-700" role="alert">{sourceError}</p>}
                            </>
                        ) : (
                            <p className="mt-1 text-sm text-amber-700">Nhân viên chưa gửi file source.</p>
                        )}
                    </div>
                    {product.rejectionReason && (
                        <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            Lý do từ chối: {product.rejectionReason}
                        </p>
                    )}
                    {product.moderationStatus === "PENDING" && (
                        <div className="space-y-3 border-t border-slate-200 pt-4">
                            <label className="block text-sm font-medium text-slate-700">
                                Lý do từ chối
                                <Input
                                    maxLength={255}
                                    value={rejectionReason}
                                    onChange={(event) => setRejectionReason(event.target.value)}
                                    className="mt-1 rounded-none"
                                    placeholder="Bắt buộc nếu từ chối (tối đa 255 ký tự)"
                                />
                            </label>
                            {actionError && <p className="text-sm text-red-700" role="alert">{actionError}</p>}
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    disabled={moderateProduct.isPending}
                                    className="rounded-sm bg-green-700 text-white hover:bg-green-800"
                                    onClick={() => moderateProduct.mutate("approve")}
                                >
                                    Duyệt sản phẩm
                                </Button>
                                <Button
                                    variant="outline"
                                    disabled={moderateProduct.isPending || !rejectionReason.trim()}
                                    className="rounded-sm border-red-300 text-red-700 hover:bg-red-50"
                                    onClick={() => moderateProduct.mutate("reject")}
                                >
                                    Từ chối
                                </Button>
                            </div>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className="mt-1 text-sm text-slate-800">{value}</dd>
        </div>
    );
}

function Pagination({
    page,
    totalPages,
    first,
    last,
    onChange,
}: {
    page: number;
    totalPages: number;
    first: boolean;
    last: boolean;
    onChange: (page: number) => void;
}) {
    return (
        <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Trang {page + 1} / {Math.max(totalPages, 1)}</span>
            <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={first} onClick={() => onChange(page - 1)}>Trước</Button>
                <Button variant="outline" size="sm" disabled={last} onClick={() => onChange(page + 1)}>Sau</Button>
            </div>
        </div>
    );
}
