import {
  Layers,
  LayoutDashboard,
  Plus,
  LogOut,
  Search,
  ShoppingBag,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CategoryDropdown from "@/components/common/CategoryDropdown";
import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation, useNavigationType, useNavigate } from "react-router-dom";
import { useCart } from "@/hooks/useCart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { account as readAccount } from "@/lib/market";
import { useLogout } from "@/hooks/useLogout";
import { useCategories } from "@/hooks/useCategories";
export function Brand() {
  return (
    <Link className="brand" aria-label="DesignMarket" to="/">
      <Layers />
      <span>
        Design<span className="text-primary">Market</span>
      </span>
    </Link>
  );
}

export default function Header() {
  const navigate = useNavigate(),
    logout = useLogout();
  const { items } = useCart();
  const [open, setOpen] = useState(false);
  const { search, pathname } = useLocation();
  const account = readAccount(),
    role = account?.roleName?.toUpperCase();
  function filter(name: string, value: string) {
    const p = new URLSearchParams(pathname === "/" ? search : "");
    p.delete("page");
    if (value) p.set(name, value);
    else p.delete(name);
    navigate("/?" + p);
  }
  return (
    <header className="sticky top-0 z-40 border-b bg-white">
      <div className="wrap store-nav">
        <Brand />
        <CategoryDropdown
          open={open}
          onOpenChange={setOpen}
          onSelectCategory={(id) => filter("categoryId", String(id ?? ""))}
        />
        <form
          key={search}
          className="relative min-w-0 flex-1"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            filter("keyword", String(new FormData(e.currentTarget).get("q")).trim());
          }}
        >
          <Input
            aria-label="Tìm kiếm thiết kế"
            name="q"
            defaultValue={new URLSearchParams(search).get("keyword") || ""}
            type="search"
            placeholder="Tìm kiếm sản phẩm thiết kế…"
            className="w-full pr-12"
          />
          <button aria-label="Tìm kiếm" className="absolute inset-y-0 right-0 px-3 text-primary">
            <Search size={20} />
          </button>
        </form>
        {account ? (
          <>
            {role === "EMPLOYEE" && (
              <Link
                className="hidden items-center gap-1 text-sm font-semibold text-primary lg:flex"
                to="/employee/products/new"
              >
                <Plus size={17} />
                Đăng bán
              </Link>
            )}
            {(role === "EMPLOYEE" || role === "ADMIN") && (
              <Link
                aria-label="Trang quản lý"
                className="flex items-center gap-2 rounded-lg bg-sky-50 p-2.5 text-sm font-semibold text-sky-700"
                to={role === "ADMIN" ? "/admin" : "/employee"}
              >
                <LayoutDashboard size={18} />
                <span className="hidden lg:inline">{role === "ADMIN" ? "Quản trị" : "Quản lý"}</span>
              </Link>
            )}
            <Link aria-label={"Giỏ hàng, " + items.length + " sản phẩm"} className="relative p-2" to="/cart">
              <ShoppingCart size={21} />
              {items.length > 0 && (
                <span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 text-xs text-white">
                  {items.length}
                </span>
              )}
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Mở menu tài khoản"
                className="flex items-center gap-2 rounded-full bg-slate-100 p-2.5"
              >
                <UserRound size={19} />
                <span className="hidden max-w-32 truncate text-sm xl:block">{account.username}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <p className="border-b px-3 py-2 font-semibold">{account.fullName || account.username}</p>
                {role === "EMPLOYEE" && (
                  <DropdownMenuItem onClick={() => navigate("/employee/products/new")}>
                    <Plus />
                    Đăng bán sản phẩm
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => navigate("/account")}>
                  <UserRound />
                  Tài khoản của tôi
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/account/orders")}>
                  <ShoppingBag />
                  Lịch sử mua hàng
                </DropdownMenuItem>
                <hr className="my-1" />
                <DropdownMenuItem className="logout" onClick={logout}>
                  <LogOut />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <>
            <Link className="text-sm font-medium" to="/auth">
              Đăng nhập
            </Link>
            <Button onClick={() => navigate("/auth?mode=register")}>Đăng ký</Button>
          </>
        )}
      </div>
    </header>
  );
}
export function Footer() {
  const { pathname } = useLocation();
  return /^\/(admin|employee|auth)/.test(pathname) ? null : <StoreFooter />;
}
function StoreFooter() {
  const { data } = useCategories({ page: 0, size: 50, status: "ACTIVE" });
  return (
    <footer className="mt-12 border-t bg-white py-10">
      <div className="wrap grid gap-7 text-sm sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Brand />
          <p className="mt-3 text-slate-600">Kho thiết kế số cho những ý tưởng của bạn.</p>
          <p className="mt-3">© {new Date().getFullYear()} DesignMarket</p>
        </div>
        <div className="grid content-start gap-2">
          <b>Danh mục</b>
          {data?.content.map((c) => (
            <Link key={c.id} to={"/?categoryId=" + c.id}>
              {c.name}
            </Link>
          ))}
        </div>
        <div className="grid content-start gap-2">
          <b>Mua sắm</b>
          <Link to="/cart">Giỏ hàng</Link>
          <Link to="/account/orders">Lịch sử mua hàng</Link>
          <Link to="/account">Thông tin cá nhân</Link>
        </div>
      </div>
    </footer>
  );
}
export function ScrollPosition() {
  const location = useLocation(),
    action = useNavigationType();
  useEffect(() => {
    history.scrollRestoration = "manual";
    return () => {
      history.scrollRestoration = "auto";
    };
  }, []);
  useLayoutEffect(() => {
    const key = "scroll:" + location.key;
    const y =
      action === "POP"
        ? Number(sessionStorage.getItem(key))
        : location.state?.keepScroll
          ? window.scrollY
          : 0;
    window.scrollTo(0, y);
    const observer = new ResizeObserver(() => {
      if (y && scrollY < y) {
        window.scrollTo(0, y);
      }
      if (scrollY >= y) observer.disconnect();
    });
    observer.observe(document.body);
    const timer = setTimeout(() => observer.disconnect(), 1800);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      sessionStorage.setItem(key, String(window.scrollY));
    };
  }, [location.key, location.state, action]);
  return null;
}
