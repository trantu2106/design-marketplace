import axios from "axios";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { getCurrentAccount } from "@/services/authService";
import { HomePage } from "../pages/home/homePage";
const AuthPage = lazy(() => import("../pages/auth/AuthPage").then((m) => ({ default: m.AuthPage })));
const AccountPage = lazy(() =>
  import("../pages/account/AccountPage").then((m) => ({ default: m.AccountPage })),
);
const OrderHistoryPage = lazy(() =>
  import("../pages/account/OrderHistoryPage").then((m) => ({ default: m.OrderHistoryPage })),
);
const ProductDetailPage = lazy(() =>
  import("../pages/products/ProductDetailPage").then((m) => ({ default: m.ProductDetailPage })),
);
const CartPage = lazy(() => import("../pages/cart/CartPage").then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() =>
  import("../pages/checkout/CheckoutPage").then((m) => ({ default: m.CheckoutPage })),
);
const DemoPaymentPage = lazy(() =>
  import("../pages/checkout/DemoPaymentPage").then((m) => ({ default: m.DemoPaymentPage })),
);
const PortalLayout = lazy(() =>
  import("../pages/portal/PortalLayout").then((m) => ({ default: m.PortalLayout })),
);
const AdminAllProductsPage = lazy(() =>
  import("../pages/admin/AdminProductsPage").then((m) => ({ default: m.AdminAllProductsPage })),
);
const AdminPendingProductsPage = lazy(() =>
  import("../pages/admin/AdminProductsPage").then((m) => ({ default: m.AdminPendingProductsPage })),
);
const AdminProductDetailPage = lazy(() =>
  import("../pages/admin/AdminProductsPage").then((m) => ({ default: m.AdminProductDetailPage })),
);
const AdminUsersPage = lazy(() =>
  import("../pages/admin/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage })),
);
const AdminOrdersPage = lazy(() =>
  import("../pages/admin/AdminOrdersPage").then((m) => ({ default: m.AdminOrdersPage })),
);
const AdminReportsPage = lazy(() =>
  import("../pages/admin/AdminReportsPage").then((m) => ({ default: m.AdminReportsPage })),
);
const Overview = lazy(() => import("../pages/admin/AdminReportsPage").then((m) => ({ default: m.Overview })));
const EmployeeProductSubmissionPage = lazy(() =>
  import("../pages/employee/EmployeeProductsPage").then((m) => ({
    default: m.EmployeeProductSubmissionPage,
  })),
);
const EmployeeProductsPage = lazy(() =>
  import("../pages/employee/EmployeeProductsPage").then((m) => ({ default: m.EmployeeProductsPage })),
);
const EmployeeProductEditPage = lazy(() =>
  import("../pages/employee/EmployeeProductsPage").then((m) => ({ default: m.EmployeeProductEditPage })),
);
const EmployeeOrdersPage = lazy(() =>
  import("../pages/employee/EmployeeOrdersPage").then((m) => ({ default: m.EmployeeOrdersPage })),
);
const EmployeeReviewsPage = lazy(() =>
  import("../pages/employee/EmployeeReviewsPage").then((m) => ({ default: m.EmployeeReviewsPage })),
);
import type { AccountResponse } from "@/types/auth";

type AuthCheck = "checking" | "authenticated" | "unauthenticated" | "error";

function RequireAuth({ children }: { children: ReactNode }) {
  const [authCheck, setAuthCheck] = useState<AuthCheck>(() =>
    localStorage.getItem("accessToken") ? "checking" : "unauthenticated",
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
        Không thể xác thực tài khoản. Vui lòng kiểm tra kết nối rồi tải lại trang.
      </main>
    );
  }

  return children;
}

function RequireRole({ role, children }: { role: "ADMIN" | "EMPLOYEE"; children: ReactNode }) {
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
    <Suspense
      fallback={
        <p role="status" className="p-8 text-center">
          Đang tải…
        </p>
      }
    >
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
          <Route index element={<Overview />} />
          <Route path="products/pending" element={<AdminPendingProductsPage />} />
          <Route path="products" element={<AdminAllProductsPage />} />
          <Route path="products/:id" element={<AdminProductDetailPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
        </Route>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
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
    </Suspense>
  );
}
