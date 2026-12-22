import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useList } from "@/hooks/useList";
import { orderStatus } from "@/lib/status";
import { DateRangeFields, Filters, SelectFilter, Pages } from "@/components/common/ListTools";
import { Modal, Skeleton } from "@/components/common/Feedback";
import { ProductImage } from "@/components/products/ProductImage";
import { getAdminOrders, type Order, type OrderStatus } from "@/services/orderService";
import { money, date } from "@/lib/market";
import { Button } from "@/components/ui/button";
export function AdminOrdersPage() {
  const { page, size, params } = useList();
  const [order, show] = useState<Order>();
  const filters = {
    page,
    size,
    status: (params.get("status") as OrderStatus) || undefined,
    keyword: params.get("keyword") || undefined,
    from: params.get("from") || undefined,
    to: params.get("to") || undefined,
  };
  const query = useQuery({ queryKey: ["admin-orders", filters], queryFn: () => getAdminOrders(filters) });
  return (
    <div className="space-y-5">
      <h1 className="font-bold">Quản lý đơn hàng</h1>
      <p className="text-sm">Tra cứu đơn và kiểm tra trạng thái thanh toán mô phỏng.</p>
      <Filters placeholder="Mã đơn, tên hoặc email">
        <SelectFilter name="status" label="Tất cả trạng thái" options={orderStatus} />
        <DateRangeFields from={filters.from} to={filters.to} />
      </Filters>
      {filters.from && filters.to && filters.from > filters.to ? (
        <p role="alert">Ngày kết thúc phải từ ngày bắt đầu trở đi.</p>
      ) : query.isError ? (
        <p>
          Không tải được đơn hàng. <Button onClick={() => query.refetch()}>Thử lại</Button>
        </p>
      ) : query.isLoading ? (
        <Skeleton />
      ) : (
        query.data && (
          <>
            {!query.data.content.length ? (
              <p className="panel p-8 text-center">Không tìm thấy đơn hàng.</p>
            ) : (
              <div className="panel overflow-x-auto">
                <table className="min-w-[890px] text-left">
                  <thead>
                    <tr>
                      <th>Đơn hàng</th>
                      <th>Khách hàng</th>
                      <th>Sản phẩm</th>
                      <th className="text-right">Tổng tiền</th>
                      <th>Thanh toán</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.content.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <b>{o.orderCode}</b>
                          <p>{date(o.createdAt)}</p>
                        </td>
                        <td>
                          {o.customerName}
                          <p className="text-xs">{o.customerEmail}</p>
                        </td>
                        <td>{o.items.length}</td>
                        <td className="text-right">{money(o.totalAmount)}</td>
                        <td>
                          <span
                            className={
                              "inline-flex px-2 py-1 text-xs " +
                              (o.status === "PAID"
                                ? "bg-green-100 text-green-800"
                                : o.status === "CANCELLED"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-800")
                            }
                          >
                            {orderStatus[o.status]}
                          </span>
                        </td>
                        <td>
                          <Button size="sm" variant="secondary" onClick={() => show(o)}>
                            Chi tiết
                          </Button>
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
      {order && (
        <Modal title={order.orderCode} close={() => show(undefined)}>
          <p>
            {order.customerName} · {order.customerEmail}
          </p>
          <p className="my-3 text-sm">Ngày đặt {date(order.createdAt)}</p>
          <p>
            {orderStatus[order.status]} {order.paidAt && " · " + date(order.paidAt)}
          </p>
          <ul className="my-4 divide-y">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <ProductImage
                  productId={i.productId}
                  imageUrl="preview"
                  alt={i.productName}
                  className="size-14 rounded-lg"
                />
                {i.productName}
                <span className="ml-auto">{money(i.unitPrice)}</span>
              </li>
            ))}
          </ul>
          <strong>Tổng cộng {money(order.totalAmount)}</strong>
        </Modal>
      )}
    </div>
  );
}
