import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, CircleDollarSign, PackageCheck, ShoppingBag, Users } from "lucide-react";
import { getAdminReport } from "@/services/orderService";

function formatPrice(value: number) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(value);
}

function getErrorMessage(error: unknown) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? "Không thể tải báo cáo.";
    }
    return error instanceof Error ? error.message : "Không thể tải báo cáo.";
}

export function AdminReportsPage() {
    const reportQuery = useQuery({
        queryKey: ["admin-report"],
        queryFn: getAdminReport,
    });

    const report = reportQuery.data;
    const cards = report ? [
        { label: "Doanh thu đã thanh toán", value: formatPrice(report.paidRevenue), icon: CircleDollarSign },
        { label: "Tổng đơn hàng", value: report.totalOrders.toLocaleString("vi-VN"), icon: ShoppingBag },
        { label: "Đơn chờ thanh toán", value: report.pendingOrders.toLocaleString("vi-VN"), icon: BarChart3 },
        { label: "Đơn đã thanh toán", value: report.paidOrders.toLocaleString("vi-VN"), icon: PackageCheck },
        { label: "Tổng tài khoản", value: report.totalUsers.toLocaleString("vi-VN"), icon: Users },
        { label: "Sản phẩm đã bán", value: report.productsSold.toLocaleString("vi-VN"), icon: PackageCheck },
    ] : [];

    return (
        <div className="space-y-5">
            <header>
                <h1 className="text-xl font-bold text-slate-900">Báo cáo</h1>
                <p className="mt-1 text-sm text-slate-500">Tổng hợp số liệu thực tế trên toàn hệ thống.</p>
            </header>

            {reportQuery.isError ? (
                <div className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                    <p>{getErrorMessage(reportQuery.error)}</p>
                    <button type="button" className="mt-2 font-semibold underline" onClick={() => void reportQuery.refetch()}>
                        Thử lại
                    </button>
                </div>
            ) : reportQuery.isLoading ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">
                    Đang tổng hợp báo cáo...
                </p>
            ) : report ? (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {cards.map(({ label, value, icon: Icon }) => (
                            <article key={label} className="border border-slate-200 bg-white p-5">
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-sm text-slate-500">{label}</p>
                                    <Icon className="size-5 text-sky-700" aria-hidden="true" />
                                </div>
                                <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
                            </article>
                        ))}
                    </div>
                    <p className="border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                        Doanh thu và số sản phẩm đã bán chỉ tính đơn có trạng thái đã thanh toán.
                        Thanh toán trên hệ thống hiện là mô phỏng; doanh thu trong báo cáo là số liệu demo, không phải tiền thật.
                        Chưa kết nối cổng thanh toán thật.
                        {report.cancelledOrders > 0 && (
                            <span className="block mt-1">Đơn đã hủy: {report.cancelledOrders.toLocaleString("vi-VN")}.</span>
                        )}
                    </p>
                </>
            ) : null}
        </div>
    );
}
