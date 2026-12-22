import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import {
  Wallet,
  Receipt,
  Users,
  Package,
  Clock,
  CheckCircle,
  ShoppingBag,
  ClipboardCheck,
} from "lucide-react";
import {
  getAdminReport,
  getAdminOrders,
  getSales,
  type Sales,
  type AdminReport,
} from "@/services/orderService";
import { getAdminProducts, getPendingAdminProducts } from "@/services/productService";
import { money, date } from "@/lib/market";
import { DateRangeFields } from "@/components/common/ListTools";
import { Skeleton } from "@/components/common/Feedback";
import { Button } from "@/components/ui/button";
import { orderStatus } from "@/lib/status";

function Stats({ data, products, pending }: { data: AdminReport; products?: number; pending?: number }) {
  const metrics = [
    ["Doanh thu đã thanh toán", money(data.paidRevenue), Wallet],
    ["Tổng đơn hàng", data.totalOrders, Receipt],
    ["Đơn chờ thanh toán", data.pendingOrders, Clock],
    ["Đơn đã thanh toán", data.paidOrders, CheckCircle],
    ["Tổng tài khoản hiện tại", data.totalUsers, Users],
    ["Sản phẩm đã bán", data.productsSold, ShoppingBag],
    ...(products === undefined ? [] : [["Tổng sản phẩm", products, Package] as const]),
    ...(pending === undefined ? [] : [["Chờ duyệt", pending, ClipboardCheck] as const]),
  ] as const;
  return (
    <div
      className={
        "grid gap-4 sm:grid-cols-2 " + (products === undefined ? "xl:grid-cols-3" : "xl:grid-cols-4")
      }
    >
      {metrics.map(([label, value, Icon]) => (
        <div key={label} className="panel p-5">
          <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-600">
            {label}
            <Icon className="size-9 shrink-0 rounded-xl bg-blue-50 p-2 text-primary" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
        </div>
      ))}
    </div>
  );
}
function Notice() {
  return (
    <p className="text-sm text-slate-600">
      Dữ liệu doanh thu được tính từ các giao dịch thanh toán mô phỏng.
    </p>
  );
}
function Recent() {
  const q = useQuery({
    queryKey: ["admin-orders", "recent"],
    queryFn: () => getAdminOrders({ page: 0, size: 5 }),
  });
  return (
    <section className="panel p-5">
      <h2 className="mb-3 text-lg font-semibold">Đơn hàng gần đây</h2>
      {q.isError ? (
        <Button onClick={() => q.refetch()}>Thử lại</Button>
      ) : !q.data ? (
        <Skeleton />
      ) : !q.data.content.length ? (
        "Chưa có đơn hàng."
      ) : (
        q.data.content.map((o) => (
          <Link
            key={o.id}
            to={"/admin/orders?keyword=" + encodeURIComponent(o.orderCode)}
            className="flex flex-wrap justify-between gap-2 border-t py-3 text-sm hover:text-primary"
          >
            <div>
              <b>{o.orderCode}</b>
              <p>{date(o.createdAt)}</p>
            </div>
            <div className="text-right">
              {money(o.totalAmount)}
              <p>{orderStatus[o.status]}</p>
            </div>
          </Link>
        ))
      )}
    </section>
  );
}
export function Overview() {
  const summary = useQuery({ queryKey: ["admin-report"], queryFn: getAdminReport });
  const products = useQuery({
    queryKey: ["admin-products", "count"],
    queryFn: () => getAdminProducts({ page: 0, size: 1 }),
  });
  const pending = useQuery({
    queryKey: ["admin-pending-products", "recent"],
    queryFn: () => getPendingAdminProducts({ page: 0, size: 5 }),
  });
  const failed = [summary, products, pending].filter((q) => q.isError);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between gap-3">
        <h1 className="font-bold">Tổng quan cửa hàng</h1>
        <Link className="font-semibold text-primary" to="/admin/reports">
          Xem báo cáo →
        </Link>
      </div>
      <Notice />
      {failed.length > 0 && (
        <p role="alert">
          Chưa tải được một số dữ liệu.{" "}
          <Button onClick={() => failed.forEach((q) => q.refetch())}>Thử lại</Button>
        </p>
      )}
      {summary.data ? (
        <Stats
          data={summary.data}
          products={products.data?.totalElements}
          pending={pending.data?.totalElements}
        />
      ) : (
        summary.isLoading && <Skeleton />
      )}
      <div className="grid gap-5 xl:grid-cols-2">
        <Recent />
        <section className="panel p-5">
          <h2 className="mb-3 text-lg font-semibold">Đang chờ duyệt</h2>
          {pending.data?.empty
            ? "Không còn sản phẩm chờ duyệt."
            : pending.data?.content.map((p) => (
                <Link
                  className="flex flex-wrap items-center justify-between gap-2 border-t py-3 text-sm hover:text-primary"
                  key={p.id}
                  to={"/admin/products/" + p.id + "?from=pending"}
                >
                  <div>
                    <b>{p.name}</b>
                    <p>{date(p.createdAt)}</p>
                  </div>
                  <span className="text-primary">Xem chi tiết</span>
                </Link>
              ))}
          <Link className="mt-4 block text-sm font-semibold text-primary" to="/admin/products/pending">
            Xem tất cả →
          </Link>
        </section>
      </div>
    </div>
  );
}
function localDay(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function Charts({ data }: { data: Sales }) {
  const totals = data.days.reduce(
    (a, d) => ({
      paidRevenue: a.paidRevenue + d.revenue,
      totalOrders: a.totalOrders + d.orders,
      pendingOrders: a.pendingOrders + d.pending,
      paidOrders: a.paidOrders + d.paid,
      cancelledOrders: a.cancelledOrders + d.cancelled,
    }),
    { paidRevenue: 0, totalOrders: 0, pendingOrders: 0, paidOrders: 0, cancelledOrders: 0 },
  );
  const end = (totals.paidOrders / totals.totalOrders) * 100,
    waiting = end + (totals.pendingOrders / totals.totalOrders) * 100;
  return (
    <>
      <Stats data={{ ...totals, totalUsers: data.totalUsers, productsSold: data.productsSold }} />
      {!totals.totalOrders ? (
        <p className="panel p-10 text-center">Chưa có đơn hàng trong khoảng thời gian này.</p>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {(["revenue", "orders"] as const).map((k) => {
              const max = Math.max(1, ...data.days.map((d) => d[k])),
                label = k === "orders" ? "Số đơn hàng" : "Doanh thu đã thanh toán";
              return (
                <section key={k} className="panel p-5">
                  <h2 className="font-semibold">{label} theo ngày đặt</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Chỉ hiển thị ngày có đơn · Cao nhất{" "}
                    {k === "orders" ? max : money(Math.max(...data.days.map((d) => d[k])))}
                  </p>
                  {k === "revenue" && data.days.length > 1 ? (
                    <RevenueChart days={data.days} />
                  ) : (
                    <div className="mt-4 flex h-48 items-end gap-2 overflow-x-auto border-b">
                      {data.days.map((d) => {
                        const title =
                          d.date + " · " + (k === "orders" ? d.orders + " đơn" : money(d.revenue));
                        return (
                          <div
                            tabIndex={0}
                            title={title}
                            aria-label={title}
                            className="group relative flex h-full min-w-16 flex-1 flex-col items-center justify-end gap-2 text-xs"
                            key={d.date}
                          >
                            <span className="absolute top-0 z-10 hidden rounded bg-slate-900 p-1 text-center text-white group-hover:block group-focus:block">
                              {title}
                            </span>
                            <span
                              className={
                                "w-3/4 max-w-14 rounded-t-md " +
                                (k === "orders" ? "bg-sky-700" : "bg-blue-500")
                              }
                              style={{ height: (d[k] / max) * 72 + "%" }}
                            />
                            <span>{d.date.slice(5).split("-").reverse().join("/")}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="panel p-5">
              <h2 className="font-semibold">Tỷ lệ trạng thái đơn hàng</h2>
              <div className="mt-5 flex flex-wrap items-center justify-around gap-4">
                <div
                  className="grid size-36 place-items-center rounded-full"
                  style={{
                    background:
                      "conic-gradient(#16a34a " +
                      end +
                      "%, #d97706 " +
                      end +
                      "% " +
                      waiting +
                      "%, #dc2626 " +
                      waiting +
                      "%)",
                  }}
                >
                  <b className="grid size-24 place-items-center rounded-full bg-white">
                    {totals.totalOrders} đơn
                  </b>
                </div>
                <ul className="space-y-3 text-sm">
                  {[totals.paidOrders, totals.pendingOrders, totals.cancelledOrders].map((n, i) => (
                    <li key={i} title={((n / totals.totalOrders) * 100).toFixed(1) + "%"}>
                      <span
                        className={
                          "mr-2 inline-block size-3 rounded-full " +
                          ["bg-success", "bg-warning", "bg-destructive"][i]
                        }
                      />
                      {Object.values(orderStatus)[i]} · {n}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
            <section className="panel space-y-3 p-5">
              <h2 className="font-semibold">5 sản phẩm bán chạy nhất</h2>
              {!data.top.length
                ? "Chưa có sản phẩm đã bán."
                : data.top.map((p, i) => (
                    <div key={p.id} className="flex justify-between gap-3 border-t pt-3 text-sm">
                      <span>
                        {i + 1}. {p.name}
                      </span>
                      <b>{p.sold} lượt</b>
                    </div>
                  ))}
            </section>
          </div>
        </>
      )}
    </>
  );
}
export function AdminReportsPage() {
  const [params, set] = useSearchParams(),
    now = new Date(),
    today = localDay(now),
    preset = params.get("period") || "30";
  const start = new Date(now);
  if (preset === "month") start.setDate(1);
  else if (preset === "year") start.setMonth(0, 1);
  else start.setDate(now.getDate() - Number(["1", "7", "30"].includes(preset) ? preset : 30) + 1);
  const from = params.get("from") || localDay(start),
    to = params.get("to") || today;
  const query = useQuery({
    queryKey: ["sales", from, to],
    queryFn: () => getSales(from, to),
    enabled: from <= to,
  });
  return (
    <div className="space-y-5">
      <h1 className="font-bold">Báo cáo thống kê</h1>
      <Notice />
      <form
        key={params.toString()}
        className="filters text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          set({ period: "custom", from: String(form.get("from")), to: String(form.get("to")) });
        }}
      >
        <select
          aria-label="Khoảng thời gian"
          value={preset}
          onChange={(e) => set({ period: e.target.value })}
        >
          <option value="1">Hôm nay</option>
          <option value="7">7 ngày gần nhất</option>
          <option value="30">30 ngày gần nhất</option>
          <option value="month">Tháng này</option>
          <option value="year">Năm nay</option>
          <option value="custom">Tùy chọn</option>
        </select>
        <DateRangeFields from={from} to={to} required />
        <Button type="submit">Áp dụng</Button>
      </form>
      <p className="text-sm">Tính theo ngày đặt đơn. Doanh thu chỉ gồm đơn đã thanh toán.</p>
      {from > to ? (
        <p role="alert">Ngày kết thúc phải từ ngày bắt đầu trở đi.</p>
      ) : query.isError ? (
        <p>
          Không tải được báo cáo. <Button onClick={() => query.refetch()}>Thử lại</Button>
        </p>
      ) : query.data ? (
        <Charts data={query.data} />
      ) : (
        <Skeleton />
      )}
    </div>
  );
}
function RevenueChart({ days }: { days: Sales["days"] }) {
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const start = Date.parse(days[0].date),
    end = Date.parse(days[days.length - 1].date);
  const points = days.map((d) => ({
    x: 5 + (90 * (Date.parse(d.date) - start)) / (end - start),
    y: 85 - (70 * d.revenue) / max,
    ...d,
  }));
  const line = points.map((p) => p.x + "," + p.y).join(" ");
  return (
    <div className="relative mt-4 h-48 border-b">
      <svg className="absolute size-full" aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon fill="#eff6ff" points={"5,85 " + line + " 95,85"} />
        <polyline
          points={line}
          stroke="#2563eb"
          strokeWidth="2"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {points.map((p, i) => (
        <div
          className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary p-1"
          tabIndex={0}
          aria-label={p.date + " " + money(p.revenue)}
          key={p.date}
          style={{ top: p.y + "%", left: p.x + "%" }}
        >
          <span
            className={
              "absolute bottom-3 z-10 hidden w-max rounded bg-slate-900 p-2 text-xs text-white group-hover:block group-focus:block " +
              (i > points.length / 2 ? "right-0" : "left-0")
            }
          >
            {p.date} · {money(p.revenue)}
          </span>
        </div>
      ))}
      <div className="absolute inset-x-0 bottom-0 flex justify-between text-xs">
        <span>{days[0].date}</span>
        <span>{days[days.length - 1].date}</span>
      </div>
    </div>
  );
}
