import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAdminOrders, type OrderStatus } from "@/services/orderService";

function getErrorMessage(error: unknown) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? "Không thể tải danh sách đơn hàng.";
    }
    return error instanceof Error ? error.message : "Không thể tải danh sách đơn hàng.";
}

function formatPrice(value: number) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(value);
}

function formatDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("vi-VN").format(date);
}

function OrderStatusBadge({ status }: { status: OrderStatus }) {
    const styles = status === "PAID"
        ? "bg-green-50 text-green-700"
        : status === "CANCELLED"
            ? "bg-red-50 text-red-700"
            : "bg-amber-50 text-amber-800";
    const labels: Record<OrderStatus, string> = {
        PENDING_PAYMENT: "Chờ thanh toán",
        PAID: "Đã thanh toán",
        CANCELLED: "Đã hủy",
    };

    return <span className={`inline-flex px-2 py-1 text-xs font-medium ${styles}`}>{labels[status]}</span>;
}

export function AdminOrdersPage() {
    const [page, setPage] = useState(0);
    const [searchInput, setSearchInput] = useState("");
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState<OrderStatus | "">("");
    const ordersQuery = useQuery({
        queryKey: ["admin-orders", page, keyword, status],
        queryFn: () => getAdminOrders({
            keyword: keyword || undefined,
            status: status || undefined,
            page,
            size: 10,
        }),
    });

    const handleSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setPage(0);
        setKeyword(searchInput.trim());
    };

    return (
        <div className="space-y-5">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Quản lý đơn hàng</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Thanh toán hiện được mô phỏng để demo, không phát sinh giao dịch tiền thật.
                    </p>
                </div>
                <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md">
                    <Input
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="Tìm mã đơn, tên hoặc email"
                        aria-label="Tìm đơn hàng"
                    />
                    <Button type="submit" variant="outline" aria-label="Tìm kiếm">
                        <Search className="size-4" />
                        Tìm
                    </Button>
                </form>
            </header>

            <label className="flex items-center gap-2 text-sm text-slate-600">
                Trạng thái
                <select
                    className="h-10 border border-slate-200 bg-white px-3"
                    value={status}
                    onChange={(event) => {
                        setPage(0);
                        setStatus(event.target.value as OrderStatus | "");
                    }}
                >
                    <option value="">Tất cả</option>
                    <option value="PENDING_PAYMENT">Chờ thanh toán</option>
                    <option value="PAID">Đã thanh toán</option>
                    <option value="CANCELLED">Đã hủy</option>
                </select>
            </label>

            {ordersQuery.isError ? (
                <div className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                    <p>{getErrorMessage(ordersQuery.error)}</p>
                    <button type="button" className="mt-2 font-semibold underline" onClick={() => void ordersQuery.refetch()}>
                        Thử lại
                    </button>
                </div>
            ) : ordersQuery.isLoading ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">
                    Đang tải đơn hàng...
                </p>
            ) : ordersQuery.data?.empty ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">
                    Không tìm thấy đơn hàng.
                </p>
            ) : ordersQuery.data ? (
                <>
                    <div className="overflow-x-auto border border-slate-200 bg-white">
                        <table className="w-full min-w-[880px] border-collapse text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Mã đơn / ngày đặt</th>
                                    <th className="px-4 py-3">Khách hàng</th>
                                    <th className="px-4 py-3">Sản phẩm</th>
                                    <th className="px-4 py-3">Tổng tiền</th>
                                    <th className="px-4 py-3">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {ordersQuery.data.content.map((order) => (
                                    <tr key={order.id} className="align-top">
                                        <td className="px-4 py-3">
                                            <p className="font-semibold text-slate-800">{order.orderCode}</p>
                                            <p className="mt-1 text-xs text-slate-500">{formatDate(order.createdAt)}</p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-slate-800">{order.customerName || "Khách hàng"}</p>
                                            <p className="mt-1 text-xs text-slate-500">{order.customerEmail || "—"}</p>
                                        </td>
                                        <td className="max-w-[320px] px-4 py-3">
                                            <ul className="space-y-1">
                                                {order.items.map((item) => (
                                                    <li key={item.id} className="text-slate-700">
                                                        {item.productName}
                                                        <span className="ml-2 text-xs text-slate-500">
                                                            {formatPrice(item.unitPrice)}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                                            {formatPrice(order.totalAmount)}
                                        </td>
                                        <td className="px-4 py-3"><OrderStatusBadge status={order.status} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex items-center justify-between text-sm text-slate-600">
                        <span>
                            Trang {page + 1} / {Math.max(ordersQuery.data.totalPages, 1)}
                            {" · "}{ordersQuery.data.totalElements} đơn hàng
                        </span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" disabled={ordersQuery.data.first} onClick={() => setPage((value) => value - 1)}>
                                Trước
                            </Button>
                            <Button variant="outline" size="sm" disabled={ordersQuery.data.last} onClick={() => setPage((value) => value + 1)}>
                                Sau
                            </Button>
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    );
}
