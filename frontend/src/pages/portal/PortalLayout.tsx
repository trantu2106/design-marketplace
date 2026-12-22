import { Link, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ClipboardCheck,
  Receipt,
  Users,
  ChartColumn,
  Store,
  LogOut,
  PanelLeft,
  Plus,
  MessageSquare,
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { account } from "@/lib/market";
import { useLogout } from "@/hooks/useLogout";
import { Brand } from "@/components/layout/header";
import { getPendingAdminProducts } from "@/services/productService";
import { Modal } from "@/components/common/Feedback";
const admin = [
  ["/admin", "Tổng quan", LayoutDashboard],
  ["/admin/products", "Quản lý sản phẩm", Package],
  ["/admin/products/pending", "Duyệt sản phẩm", ClipboardCheck],
  ["/admin/orders", "Quản lý đơn hàng", Receipt],
  ["/admin/users", "Quản lý người dùng", Users],
  ["/admin/reports", "Báo cáo thống kê", ChartColumn],
] as const;
const staff = [
  ["/employee/products/new", "Đăng bán sản phẩm", Plus],
  ["/employee/products", "Sản phẩm của tôi", Package],
  ["/employee/orders", "Đơn hàng", Receipt],
  ["/employee/reviews", "Đánh giá", MessageSquare],
] as const;
export function PortalLayout({ role }: { role: "ADMIN" | "EMPLOYEE" }) {
  const isAdmin = role === "ADMIN",
    items = isAdmin ? admin : staff,
    user = account(),
    logout = useLogout();
  const [open, setOpen] = useState(false),
    [compact, setCompact] = useState(false);
  const { pathname, search } = useLocation();
  const pending = useQuery({
    queryKey: ["admin-pending-products", "badge"],
    queryFn: () => getPendingAdminProducts({ page: 0, size: 1 }),
    enabled: isAdmin,
    staleTime: 30000,
  });
  const listParams = new URLSearchParams(search);
  listParams.delete("from");
  const listSearch = listParams.size ? "?" + listParams : "";
  const active = /^\/admin\/products\/\d+/.test(pathname)
    ? new URLSearchParams(search).get("from") === "pending"
      ? admin[2]
      : admin[1]
    : (items.find(([path]) => pathname === path) ?? staff[1]);
  function sidebar(small: boolean) {
    return (
      <div className="flex h-full flex-col gap-5 p-4">
        {!small && (
          <>
            <Brand />
            <p className="border-b pb-4 text-sm text-slate-600">{isAdmin ? "Quản trị viên" : "Nhân viên"}</p>
          </>
        )}
        <nav className="grid gap-2">
          {items.map(([to, title, Icon]) => (
            <Link
              key={to}
              onClick={() => setOpen(false)}
              to={to === active[0] ? to + listSearch : to}
              aria-label={title}
              title={title}
              aria-current={active[0] === to ? "page" : undefined}
              className={
                "flex items-center gap-3 rounded-xl p-3 text-sm font-medium hover:bg-slate-100 " +
                (active[0] === to ? "bg-sky-50 text-sky-700" : "")
              }
            >
              <Icon size={20} />
              {!small && title}
              {!small && to.endsWith("pending") && pending.data && (
                <span className="ml-auto rounded-full bg-amber-100 px-2 text-xs text-amber-900">
                  {pending.data.totalElements}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid gap-3 border-t pt-4 text-sm">
          <Link aria-label="Về cửa hàng" className="flex gap-3 p-3" to="/">
            <Store size={20} />
            {!small && "Về cửa hàng"}
          </Link>
          <button aria-label="Đăng xuất" onClick={logout} className="flex gap-3 p-3 text-red-700">
            <LogOut size={20} />
            {!small && "Đăng xuất"}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="portal flex min-h-dvh">
      <aside
        className={
          "sticky top-0 hidden h-dvh shrink-0 overflow-auto border-r bg-white transition-all lg:block " +
          (compact ? "w-20" : "w-64")
        }
      >
        {sidebar(compact)}
      </aside>
      {open && (
        <div className="drawer">
          <Modal title="Điều hướng" close={() => setOpen(false)}>
            {sidebar(false)}
          </Modal>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="flex min-h-18 items-center gap-3 border-b bg-white px-4 sm:px-8">
          <button
            className="p-2"
            aria-label="Bật tắt thanh điều hướng"
            onClick={() => (matchMedia("(min-width:1024px)").matches ? setCompact(!compact) : setOpen(true))}
          >
            <PanelLeft size={21} />
          </button>
          <Link className="text-sm font-medium" to={active[0] + (pathname !== active[0] ? listSearch : "")}>
            {active[1]}
          </Link>
          {pathname !== active[0] && <span className="text-sm">/ Chi tiết</span>}
          <Link className="ml-auto flex items-center gap-2 text-sm" to="/account">
            <span className="grid size-10 place-items-center rounded-full bg-sky-100 font-semibold text-sky-700">
              {(user?.fullName || user?.username)?.[0]}
            </span>
            <span className="hidden sm:block">{user?.fullName || user?.username}</span>
          </Link>
        </header>
        <main className="mx-auto max-w-[1550px] p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
