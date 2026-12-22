import { apiError as getErrorMessage } from "@/lib/market";
import { useList } from "@/hooks/useList";
import { useCategories } from "@/hooks/useCategories";
import { Modal, Preview, Skeleton } from "@/components/common/Feedback";
import { moderation, selling } from "@/lib/status";
import { Filters, Pages, SelectFilter } from "@/components/common/ListTools";
import { money as formatPrice, date, notify, mime, formatFileSize } from "@/lib/market";
import { useLocation } from "react-router-dom";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ProductImage } from "@/components/products/ProductImage";
import { Button } from "@/components/ui/button";

import {
  approveAdminProduct,
  getAdminProductById,
  getAdminProducts,
  getProductSource,
  rejectAdminProduct,
} from "@/services/productService";
import type { ModerationStatus, ProductStatus } from "@/types/product";

function ModerationBadge({ status }: { status: ModerationStatus }) {
  const appearance = {
    PENDING: "bg-amber-50 text-amber-700",
    APPROVED: "bg-green-50 text-green-700",
    REJECTED: "bg-red-50 text-red-700",
  }[status];
  const label = {
    PENDING: "Chờ duyệt",
    APPROVED: "Đã duyệt",
    REJECTED: "Đã từ chối",
  }[status];

  return (
    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${appearance}`}>{label}</span>
  );
}

export function AdminAllProductsPage() {
  return <List pending={false} />;
}
export function AdminPendingProductsPage() {
  return <List pending />;
}
function List({ pending }: { pending: boolean }) {
  const { params, page, size } = useList();
  const categories = useCategories({ page: 0, size: 50, status: "ACTIVE" });
  const filters = {
    keyword: params.get("keyword") || undefined,
    moderationStatus: pending
      ? ("PENDING" as const)
      : (params.get("moderationStatus") as ModerationStatus) || undefined,
    sellingStatus: (params.get("sellingStatus") as ProductStatus) || undefined,
    categoryId: Number(params.get("categoryId")) || undefined,
    page,
    size,
    sort: params.get("sort") || "createdAt,desc",
  };
  const query = useQuery({
    queryKey: [pending ? "admin-pending-products" : "admin-products", filters],
    queryFn: () => getAdminProducts(filters),
  });
  const dest = new URLSearchParams(params);
  if (pending) dest.set("from", "pending");
  return (
    <div className="space-y-5">
      <h1 className="font-bold">
        {pending ? "Sản phẩm chờ duyệt" : "Quản lý sản phẩm"}{" "}
        <span className="rounded-full bg-blue-100 px-3 py-1 text-base text-blue-800">
          {query.data?.totalElements}
        </span>
      </h1>
      <Filters placeholder="Tìm theo tên sản phẩm">
        <SelectFilter
          name="categoryId"
          label="Danh mục"
          options={Object.fromEntries(categories.data?.content.map((c) => [c.id, c.name]) ?? [])}
        />
        {!pending && <SelectFilter name="moderationStatus" label="Kiểm duyệt" options={moderation} />}
        <SelectFilter name="sellingStatus" label="Trạng thái bán" options={selling} />
        <SelectFilter
          name="sort"
          label="Mới nhất"
          options={{ "createdAt,asc": "Cũ nhất", "price,asc": "Giá tăng dần", "price,desc": "Giá giảm dần" }}
        />
      </Filters>
      {query.isLoading ? (
        <Skeleton />
      ) : query.isError ? (
        <p role="alert">
          Không tải được sản phẩm. <Button onClick={() => query.refetch()}>Thử lại</Button>
        </p>
      ) : (
        query.data && (
          <>
            {!query.data.content.length ? (
              <div className="panel p-10 text-center">Không có sản phẩm phù hợp.</div>
            ) : (
              <div className="panel overflow-x-auto">
                <table className="min-w-[940px] text-left">
                  <thead>
                    <tr>
                      <th>Sản phẩm</th>
                      <th>Người đăng</th>
                      <th className="text-right">Giá bán</th>
                      <th>Kiểm duyệt</th>
                      <th>Trạng thái bán</th>
                      <th>Ngày đăng</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.content.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div className="flex max-w-xs items-center gap-3">
                            <ProductImage
                              productId={p.id}
                              imageUrl={p.imageUrl}
                              alt={p.name}
                              className="size-14 shrink-0 rounded-lg"
                            />
                            <div>
                              <b>{p.name}</b>
                              <p className="text-xs text-slate-600">
                                #{p.id} · {p.categoryName}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          {p.employeeName || "Nhân viên"} #{p.employeeId}
                        </td>
                        <td className="text-right">{formatPrice(p.price)}</td>
                        <td>
                          <ModerationBadge status={p.moderationStatus} />
                        </td>
                        <td>{selling[p.sellingStatus]}</td>
                        <td>{date(p.createdAt)}</td>
                        <td>
                          <Link
                            state={{ fromList: true }}
                            className="font-semibold text-primary"
                            to={"/admin/products/" + p.id + "?" + dest}
                          >
                            Chi tiết
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pages data={query.data} />
          </>
        )
      )}
    </div>
  );
}
export function AdminProductDetailPage() {
  const { id: idParam } = useParams();
  const id = Number(idParam);
  const navigate = useNavigate(),
    location = useLocation();
  const [decision, choose] = useState<"approve" | "reject">();
  const back = new URLSearchParams(location.search),
    pending = back.get("from") === "pending";
  back.delete("from");
  const listUrl = (pending ? "/admin/products/pending" : "/admin/products") + "?" + back;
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
    onSuccess: async (_, decision) => {
      choose(undefined);
      notify(decision === "approve" ? "Đã duyệt sản phẩm" : "Đã từ chối sản phẩm");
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
    ? getErrorMessage(sourceDownload.error, "Không thể tải tệp thiết kế gốc.")
    : "";

  if (!Number.isSafeInteger(id) || id < 1) {
    return (
      <p className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">
        Mã sản phẩm không hợp lệ.
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Chi tiết sản phẩm</h1>
          <p className="mt-1 text-sm text-slate-500">Thông tin gửi kiểm duyệt từ nhân viên.</p>
        </div>
        <Button
          variant="outline"
          onClick={() => (location.state?.fromList ? navigate(-1) : navigate(listUrl, { replace: true }))}
        >
          Quay lại
        </Button>
      </div>
      {productQuery.isLoading && (
        <p className="border border-slate-200 bg-white p-5 text-sm text-slate-500" role="status">
          Đang tải...
        </p>
      )}
      {productQuery.isError && (
        <p className="border border-red-200 bg-white p-5 text-sm text-red-700" role="alert">
          {getErrorMessage(productQuery.error, "Không thể tải chi tiết sản phẩm.")}
        </p>
      )}
      {product && (
        <section className="panel grid items-start gap-6 p-5 xl:grid-cols-2">
          <div>
            <Preview product={product} />
            <div className="mt-3 text-sm">
              {mime(product.sourceMimeType)} · {formatFileSize(product.sourceFileSizeBytes)}
            </div>
            <div className="border-t border-slate-200 pt-4">
              <h3 className="text-sm font-semibold text-slate-800">Tệp thiết kế gốc</h3>
              {product.sourceAvailable ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-2"
                    disabled={sourceDownload.isPending}
                    onClick={() => sourceDownload.mutate()}
                  >
                    {sourceDownload.isPending ? "Đang tải..." : "Tải tệp kiểm tra"}
                  </Button>
                  {sourceError && (
                    <p className="mt-2 text-sm text-red-700" role="alert">
                      {sourceError}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-1 text-sm text-amber-700">Nhân viên chưa gửi tệp thiết kế gốc.</p>
              )}
            </div>
          </div>
          <div className="space-y-4">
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
              <Detail
                label="Người đăng"
                value={(product.employeeName || "Nhân viên") + " #" + product.employeeId}
              />
              <Detail label="Trạng thái bán" value={selling[product.sellingStatus]} />
              <Detail label="Ngày đăng" value={date(product.createdAt)} />
            </dl>
            <div>
              <h3 className="text-sm font-semibold text-slate-800">Mô tả</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {product.description || "Không có mô tả."}
              </p>
            </div>
            {product.rejectionReason && (
              <p className="border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                Lý do từ chối: {product.rejectionReason}
              </p>
            )}
            {product.moderationStatus === "PENDING" && (
              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap gap-3">
                  <Button variant="success" onClick={() => choose("approve")}>
                    Duyệt sản phẩm
                  </Button>
                  <Button variant="danger" onClick={() => choose("reject")}>
                    Từ chối
                  </Button>
                </div>
                {decision && (
                  <Modal
                    close={() => {
                      if (!moderateProduct.isPending) choose(undefined);
                    }}
                    title={decision === "reject" ? "Từ chối sản phẩm?" : "Duyệt sản phẩm?"}
                  >
                    <p>{product.name}</p>
                    {decision === "reject" && (
                      <label className="mt-4 grid gap-2">
                        Lý do từ chối (bắt buộc)
                        <textarea
                          maxLength={255}
                          required
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                        />
                        <small>
                          {rejectionReason.length}/255 {!rejectionReason.trim() && "· Vui lòng nhập lý do."}
                        </small>
                      </label>
                    )}
                    {actionError && <p role="alert">{actionError}</p>}
                    <div className="mt-5 flex justify-end gap-3">
                      <Button
                        disabled={moderateProduct.isPending}
                        variant="outline"
                        onClick={() => choose(undefined)}
                      >
                        Hủy
                      </Button>
                      <Button
                        variant={decision === "approve" ? "success" : "danger"}
                        disabled={
                          moderateProduct.isPending || (decision === "reject" && !rejectionReason.trim())
                        }
                        onClick={() => moderateProduct.mutate(decision)}
                      >
                        {moderateProduct.isPending ? "Đang xử lý…" : "Xác nhận"}
                      </Button>
                    </div>
                  </Modal>
                )}
              </div>
            )}
          </div>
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
