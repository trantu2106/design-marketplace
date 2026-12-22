import { orderStatus } from "@/lib/status";
import { money as formatPrice, date as formatDate } from "@/lib/market";
import { Pages } from "@/components/common/ListTools";
import { Skeleton } from "@/components/common/Feedback";
import { useList } from "@/hooks/useList";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";

import { getEmployeeOrders, type EmployeeOrder } from "@/services/orderService";

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? "Không thể tải đơn hàng.";
  }
  return error instanceof Error ? error.message : "Không thể tải đơn hàng.";
}

function OrderStatusBadge({ status }: { status: EmployeeOrder["status"] }) {
  const styles =
    status === "PAID"
      ? "bg-green-50 text-green-700"
      : status === "CANCELLED"
        ? "bg-red-50 text-red-700"
        : "bg-amber-50 text-amber-800";

  return <span className={`inline-flex px-2 py-1 text-xs font-medium ${styles}`}>{orderStatus[status]}</span>;
}

export function EmployeeOrdersPage() {
  const { page, size } = useList();
  const ordersQuery = useQuery({
    queryKey: ["employee-orders", page, size],
    queryFn: () => getEmployeeOrders({ page, size }),
  });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold text-slate-900">Quản lý đơn hàng</h1>
        <p className="mt-1 text-sm text-slate-500">Đơn hàng có sản phẩm do bạn đăng bán.</p>
      </header>

      {ordersQuery.isError ? (
        <div className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
          <p>{getErrorMessage(ordersQuery.error)}</p>
          <button
            type="button"
            className="mt-2 font-semibold underline"
            onClick={() => void ordersQuery.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : ordersQuery.isLoading ? (
        <Skeleton />
      ) : ordersQuery.data?.empty ? (
        <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Chưa có đơn hàng chứa sản phẩm của bạn.
        </p>
      ) : ordersQuery.data ? (
        <>
          <div className="overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã đơn / ngày đặt</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">Sản phẩm của bạn</th>
                  <th className="px-4 py-3">Giá</th>
                  <th className="px-4 py-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ordersQuery.data.content.map((order) => (
                  <tr key={order.orderItemId}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{order.orderCode}</p>
                      <p className="mt-1 text-xs text-slate-500">{formatDate(order.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{order.customerName || "Khách hàng"}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{order.productName}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {formatPrice(order.unitPrice)}
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pages data={ordersQuery.data} />
        </>
      ) : null}
    </div>
  );
}
