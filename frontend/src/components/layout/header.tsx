import { ChevronDown, LogOut, Search, ShoppingBag, ShoppingCart, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CategoryDropdown from "@/components/common/CategoryDropdown";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/hooks/useCart";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface HeaderProps {
    onSearch:(keyword: string) => void;
    onSelectCategory: (categoryId: number|undefined) => void;
}

export default function Header( { onSearch, onSelectCategory }: HeaderProps) {
    const navigate = useNavigate();
    const { items: cartItems } = useCart();
    const cartCount = cartItems.length;
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [searchKeyword, setSearchKeyword] = useState("");
    const accountJson = localStorage.getItem("account");
    const account = accountJson
        ? JSON.parse(accountJson) as { username: string; roleName?: string | null }
        : null;

    const handleLogout = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("account");
        navigate("/auth", { replace: true });
    };
    const handleCategoryOpenChange = (open: boolean) => {
        setIsCategoryOpen(open);
    };

    return (
        <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-[0_1px_12px_rgba(15,23,42,0.04)] backdrop-blur-md">
            <div className="mx-auto flex h-20 max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:px-8 ">
                <a
                    href="/"
                    className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30"
                    aria-label="Trang chủ"
                >
                    <span className="hidden text-xl font-bold tracking-tight text-slate-950 sm:block">
                        Design<span className="text-sky-600">Market</span>
                    </span>
                </a>

                <CategoryDropdown
                    open={isCategoryOpen}
                    onOpenChange={handleCategoryOpenChange}
                    onSelectCategory={onSelectCategory}
                />

                <form
                    className="mx-auto flex h-11 max-w-2xl flex-1 items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition-all focus-within:border-sky-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-500/10"
                    role="search"
                    onSubmit={(e) => {
                        e.preventDefault();
                        onSearch(searchKeyword.trim());
                    }}
                >
                    <Input
                        placeholder="Tìm kiếm sản phẩm, danh mục..."
                        className="h-full flex-1 border-0 bg-transparent px-4 text-sm shadow-none placeholder:text-slate-400 focus-visible:ring-0"
                        aria-label="Tìm kiếm"
                        value={searchKeyword}
                        onChange={(e) => setSearchKeyword(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="m-1 grid size-9 shrink-0 place-items-center rounded-lg bg-slate-950 text-white transition-colors hover:bg-sky-600 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30"
                        aria-label="Tìm kiếm"
                        
                    >
                        <Search className="h-4 w-4" />
                    </button>
                </form>

                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                    <Button
                        variant="ghost"
                        size="icon-lg"
                        className="relative rounded-full text-slate-600 hover:bg-slate-100"
                        aria-label={cartCount > 0 ? `Giỏ hàng, ${cartCount} sản phẩm` : "Giỏ hàng"}
                        onClick={() => navigate("/cart")}
                    >
                        <ShoppingCart className="h-5 w-5" />
                        {cartCount > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-sky-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                                {cartCount > 99 ? "99+" : cartCount}
                            </span>
                        )}
                    </Button>
                    <span className="mx-1 hidden h-7 w-px bg-slate-200 sm:block" />
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 xl:h-11 xl:rounded-xl xl:px-4"
                            aria-label="Mở menu tài khoản"
                        >
                            <UserRound className="h-4 w-4" />
                            <span className="hidden xl:inline">
                                {account?.username ?? "Tài khoản"}
                            </span>
                            <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 xl:inline" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            {account?.roleName && ["ADMIN", "EMPLOYEE"].includes(account.roleName.toUpperCase()) && (
                                <DropdownMenuItem onClick={() => navigate(account.roleName?.toUpperCase() === "ADMIN" ? "/admin" : "/employee")}>
                                    <UserRound />
                                    Trang quản lý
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
                            <DropdownMenuItem onClick={handleLogout}>
                                <LogOut />
                                Đăng xuất
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    );
}