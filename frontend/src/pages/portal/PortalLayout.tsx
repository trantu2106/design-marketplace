import { ArrowLeft, LogOut, Store } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

export type PortalRole = "ADMIN" | "EMPLOYEE";

const navigation = {
    ADMIN: [
        { to: "/admin/products/pending", label: "Duyệt sản phẩm" },
        { to: "/admin/products", label: "Quản lý sản phẩm" },
        { to: "/admin/users", label: "Quản lý người dùng" },
        { to: "/admin/orders", label: "Quản lý đơn hàng" },
        { to: "/admin/reports", label: "Báo cáo" },
    ],
    EMPLOYEE: [
        { to: "/employee/products", label: "Sản phẩm của tôi" },
        { to: "/employee/products/new", label: "Đăng sản phẩm" },
        { to: "/employee/orders", label: "Quản lý đơn hàng" },
        { to: "/employee/reviews", label: "Quản lý đánh giá" },
    ],
};

export function PortalLayout({ role }: { role: PortalRole }) {
    const navigate = useNavigate();
    const roleLabel = role === "ADMIN" ? "Quản trị viên" : "Nhân viên";

    const handleLogout = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("account");
        navigate("/auth", { replace: true });
    };

    return (
        <main className="min-h-screen bg-slate-100">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <div className="grid size-9 place-items-center bg-sky-600 text-white">
                            <Store className="size-5" />
                        </div>
                        <div>
                            <p className="font-bold text-slate-900">DesignMarket</p>
                            <p className="text-xs text-slate-500">{roleLabel}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => navigate("/")}>
                            <ArrowLeft className="mr-1.5 size-4" />
                            Cửa hàng
                        </Button>
                        <Button variant="ghost" size="sm" onClick={handleLogout}>
                            <LogOut className="mr-1.5 size-4" />
                            Đăng xuất
                        </Button>
                    </div>
                </div>
            </header>

            <div className="mx-auto grid max-w-[1440px] gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:px-8">
                <aside className="h-fit border border-slate-200 bg-white p-3">
                    <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        {role === "ADMIN" ? "Quản trị hệ thống" : "Khu vực nhân viên"}
                    </p>
                    <nav className="flex gap-1 overflow-x-auto lg:block">
                        {navigation[role].map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end
                                className={({ isActive }) =>
                                    `block shrink-0 px-3 py-2.5 text-sm transition-colors ${
                                        isActive
                                            ? "bg-sky-50 font-semibold text-sky-700"
                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                    }`
                                }
                            >
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>
                </aside>
                <section className="min-w-0">
                    <Outlet />
                </section>
            </div>
        </main>
    );
}
