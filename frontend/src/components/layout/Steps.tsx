import { NavLink } from "react-router-dom";
export function Steps({ step }: { step: number }) {
  return (
    <ol
      aria-label="Tiến trình mua hàng"
      className="mx-auto mt-5 grid max-w-2xl grid-cols-4 gap-2 px-3 text-center text-xs sm:text-sm"
    >
      {["Giỏ hàng", "Đặt hàng", "Thanh toán", "Hoàn tất"].map((s, i) => (
        <li
          key={s}
          aria-current={step === i ? "step" : undefined}
          className={
            "border-b-2 py-3 " + (i <= step ? "border-primary font-semibold text-sky-700" : "text-slate-600")
          }
        >
          {i + 1}. {s}
        </li>
      ))}
    </ol>
  );
}
export function ProfileTabs() {
  return (
    <nav className="mx-auto mt-6 flex max-w-5xl justify-center gap-2 text-sm">
      {["/account", "/account/orders"].map((to, i) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            "rounded-lg px-4 py-3 font-semibold " + (isActive ? "bg-sky-100 text-sky-700" : "bg-white")
          }
        >
          {i ? "Lịch sử mua hàng" : "Thông tin cá nhân"}
        </NavLink>
      ))}
    </nav>
  );
}
