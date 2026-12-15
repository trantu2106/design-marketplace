import axios from "axios";
import { useEffect, useState, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { getCurrentAccount } from "@/services/authService";
import { HomePage } from "../pages/home/homePage";
import { AuthPage } from "../pages/auth/AuthPage";
import { AccountPage } from "../pages/account/AccountPage";
import { OrderHistoryPage } from "../pages/account/OrderHistoryPage";
import { ProductDetailPage } from "../pages/products/ProductDetailPage";
import { CartPage } from "../pages/cart/CartPage";
import { CheckoutPage } from "../pages/checkout/CheckoutPage";
import { DemoPaymentPage } from "../pages/checkout/DemoPaymentPage";
import { PortalLayout } from "../pages/portal/PortalLayout";
import {
    AdminAllProductsPage,
    AdminPendingProductsPage,
    AdminProductDetailPage,
} from "../pages/admin/AdminProductsPage";
import { AdminUsersPage } from "../pages/admin/AdminUsersPage";
import { AdminOrdersPage } from "../pages/admin/AdminOrdersPage";
import { AdminReportsPage } from "../pages/admin/AdminReportsPage";
import {
    EmployeeProductSubmissionPage,
    EmployeeProductsPage,
    EmployeeProductEditPage,
} from "../pages/employee/EmployeeProductsPage";
import { EmployeeOrdersPage } from "../pages/employee/EmployeeOrdersPage";
import { EmployeeReviewsPage } from "../pages/employee/EmployeeReviewsPage";
import type { AccountResponse } from "@/types/auth";

type AuthCheck = "checking" | "authenticated" | "unauthenticated" | "error";

function RequireAuth({ children }: { children: ReactNode }) {
    const [authCheck, setAuthCheck] = useState<AuthCheck>(() =>
        localStorage.getItem("accessToken") ? "checking" : "unauthenticated"
    );

    useEffect(() => {
        if (!localStorage.getItem("accessToken")) return;

        let isMounted = true;
        getCurrentAccount()
            .then((account) => {
                if (!isMounted) return;
                localStorage.setItem("account", JSON.stringify(account));
                setAuthCheck("authenticated");
            })
            .catch((error: unknown) => {
                if (!isMounted) return;

                if (axios.isAxiosError(error) && error.response) {
                    localStorage.removeItem("accessToken");
                    localStorage.removeItem("account");
                    setAuthCheck("unauthenticated");
                    return;
                }

                setAuthCheck("error");
            });

        return () => {
            isMounted = false;
        };
    }, []);

    if (authCheck === "checking") {
        return <p className="p-8 text-center text-slate-600">Đang kiểm tra đăng nhập...</p>;
    }
    if (authCheck === "unauthenticated") {
        return <Navigate to="/auth" replace />;
    }
    if (authCheck === "error") {
        return (
            <main className="p-8 text-center" role="alert">
                Không thể xác thực tài khoản. Vui lòng kiểm tra backend rồi tải lại trang.
            </main>
        );
    }

    return children;
}

function RequireRole({
    role,
    children,
}: {
    role: "ADMIN" | "EMPLOYEE";
    children: ReactNode;
}) {
    const accountJson = localStorage.getItem("account");
    let account: AccountResponse | null = null;
    if (accountJson) {
        try {
            account = JSON.parse(accountJson) as AccountResponse;
        } catch {
            account = null;
        }
    }

    if (account?.roleName?.toUpperCase() !== role) {
        return <Navigate to="/" replace />;
    }

    return children;
}

export function AppRouter() {
    return (
        <Routes>
            <Route
                path="/employee"
                element={
                    <RequireAuth>
                        <RequireRole role="EMPLOYEE">
                            <PortalLayout role="EMPLOYEE" />
                        </RequireRole>
                    </RequireAuth>
                }
            >
                <Route index element={<Navigate to="products" replace />} />
                <Route path="products" element={<EmployeeProductsPage />} />
                <Route path="products/new" element={<EmployeeProductSubmissionPage />} />
                <Route path="products/:id/edit" element={<EmployeeProductEditPage />} />
                <Route path="orders" element={<EmployeeOrdersPage />} />
                <Route path="reviews" element={<EmployeeReviewsPage />} />
            </Route>
            <Route
                path="/admin"
                element={
                    <RequireAuth>
                        <RequireRole role="ADMIN">
                            <PortalLayout role="ADMIN" />
                        </RequireRole>
                    </RequireAuth>
                }
            >
                <Route index element={<Navigate to="products/pending" replace />} />
                <Route path="products/pending" element={<AdminPendingProductsPage />} />
                <Route path="products" element={<AdminAllProductsPage />} />
                <Route path="products/:id" element={<AdminProductDetailPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
            </Route>
            <Route
                path="/"
                element={
                    <RequireAuth>
                        <HomePage />
                    </RequireAuth>
                }
            />
            <Route path="/auth" element={<AuthPage />} />
            <Route
                path="/products/:id"
                element={
                    <RequireAuth>
                        <ProductDetailPage />
                    </RequireAuth>
                }
            />
            <Route
                path="/cart"
                element={
                    <RequireAuth>
                        <CartPage />
                    </RequireAuth>
                }
            />
            <Route
                path="/checkout"
                element={
                    <RequireAuth>
                        <CheckoutPage />
                    </RequireAuth>
                }
            />
            <Route
                path="/payment/:id"
                element={
                    <RequireAuth>
                        <DemoPaymentPage />
                    </RequireAuth>
                }
            />
            <Route
                path="/account/orders"
                element={
                    <RequireAuth>
                        <OrderHistoryPage />
                    </RequireAuth>
                }
            />
            <Route
                path="/account"
                element={
                    <RequireAuth>
                        <AccountPage />
                    </RequireAuth>
                }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}