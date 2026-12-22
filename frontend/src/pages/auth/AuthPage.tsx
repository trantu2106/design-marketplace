import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { Brand } from "@/components/layout/header";
import { Eye, EyeOff, ArrowLeft, PenTool, Layers, Palette } from "lucide-react";
import { notify, apiError } from "@/lib/market";
import { type FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentAccount, login, register } from "@/services/authService";
import type { AuthResponse } from "@/types/auth";

export function AuthPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const location = useLocation();
  const [show, toggle] = useState(false);
  const [invalid, setInvalid] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<"login" | "register">(
    location.search.includes("mode=register") ? "register" : "login",
  );
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerUsername, setRegisterUsername] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) return;

    let isMounted = true;
    getCurrentAccount()
      .then((account) => {
        if (!isMounted) return;
        const roleName = account.roleName?.toUpperCase();
        navigate(roleName === "ADMIN" ? "/admin" : roleName === "EMPLOYEE" ? "/employee" : "/", {
          replace: true,
        });
      })
      .catch((requestError: unknown) => {
        if (!isMounted) return;

        if (axios.isAxiosError(requestError) && requestError.response) {
          localStorage.removeItem("accessToken");
          localStorage.removeItem("account");
        } else {
          setError("Không thể xác thực phiên đăng nhập. Bạn vẫn có thể đăng nhập lại.");
        }
      });

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const saveAuth = (auth: AuthResponse) => {
    localStorage.setItem("accessToken", auth.accessToken);
    localStorage.setItem("account", JSON.stringify(auth.account));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const auth =
        mode === "login"
          ? await login({ username: loginUsername, password: loginPassword })
          : await register({
              username: registerUsername,
              password: registerPassword,
              email: email || undefined,
              fullName: fullName || undefined,
            });

      client.clear();
      saveAuth(auth);
      notify(mode === "login" ? "Đăng nhập thành công" : "Đã tạo tài khoản");
      if (Number.isSafeInteger(location.state?.product))
        return navigate("/products/" + location.state.product, { replace: true });
      const roleName = auth.account.roleName?.toUpperCase();
      navigate(roleName === "ADMIN" ? "/admin" : roleName === "EMPLOYEE" ? "/employee" : "/", {
        replace: true,
      });
    } catch (requestError: unknown) {
      setError(
        apiError(
          requestError,
          axios.isAxiosError(requestError) && requestError.response
            ? "Vui lòng kiểm tra lại thông tin tài khoản."
            : "Không thể kết nối máy chủ.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl place-items-center gap-6 p-4 md:grid-cols-2">
      <section className="hidden min-h-[560px] w-full flex-col justify-center gap-7 rounded-3xl bg-sky-50 p-12 md:flex">
        <Brand />
        <div className="flex gap-4 text-primary">
          {[PenTool, Layers, Palette].map((Icon, i) => (
            <Icon key={i} className="size-16 rounded-2xl bg-white p-4 shadow-sm" />
          ))}
        </div>
        <h1 className="text-4xl leading-tight font-bold">
          Từ ý tưởng đến
          <br />
          bản thiết kế.
        </h1>
        <p>Tìm kiếm, mua và tải các mẫu thiết kế trong cùng một tài khoản.</p>
      </section>
      <div className="panel w-full max-w-md p-6 sm:p-8">
        <Link to="/" className="flex items-center gap-2 text-sm text-primary">
          <ArrowLeft size={16} />
          Về cửa hàng
        </Link>
        <h2 className="mt-6 mb-2 text-2xl font-bold">
          {mode === "login" ? "Chào mừng trở lại" : "Tạo tài khoản"}
        </h2>
        <p className="mb-5 text-sm">Nhập thông tin để tiếp tục với DesignMarket.</p>
        <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm font-semibold ${mode === "login" ? "bg-white shadow-sm" : "text-slate-500"}`}
            disabled={isSubmitting}
            onClick={() => {
              setMode("login");
              setInvalid({});
              setError("");
              toggle(false);
            }}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm font-semibold ${mode === "register" ? "bg-white shadow-sm" : "text-slate-500"}`}
            disabled={isSubmitting}
            onClick={() => {
              setMode("register");
              setInvalid({});
              setError("");
              toggle(false);
            }}
          >
            Đăng ký
          </button>
        </div>

        <form
          onInput={() => setInvalid({})}
          onInvalid={(e) => {
            const el = e.target as HTMLInputElement;
            setInvalid((prev) => ({
              ...prev,
              [el.id]:
                el.id === "password"
                  ? "Nhập mật khẩu" + (mode === "register" ? " từ 8 ký tự." : ".")
                  : el.id === "username"
                    ? "Kiểm tra tên đăng nhập" + (mode === "register" ? " (3–50 ký tự)." : ".")
                    : "Thông tin chưa hợp lệ.",
            }));
          }}
          className="space-y-4"
          onSubmit={submit}
        >
          {mode === "register" && (
            <div>
              <label htmlFor="fullName" className="mb-1 block text-sm font-medium">
                Họ tên
              </label>
              <div className="relative">
                <Input
                  id="fullName"
                  maxLength={100}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                />
              </div>
              <p role="alert" className="text-sm text-red-700">
                {invalid.fullName}
              </p>
            </div>
          )}
          <div>
            <label htmlFor="username" className="mb-1 block text-sm font-medium">
              Tên đăng nhập
            </label>
            <div className="relative">
              <Input
                id="username"
                autoComplete="username"
                minLength={mode === "register" ? 3 : undefined}
                maxLength={mode === "register" ? 50 : undefined}
                value={mode === "login" ? loginUsername : registerUsername}
                onChange={(event) =>
                  mode === "login"
                    ? setLoginUsername(event.target.value)
                    : setRegisterUsername(event.target.value)
                }
                required
              />
            </div>
            <p role="alert" className="text-sm text-red-700">
              {invalid.username}
            </p>
          </div>
          {mode === "register" && (
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium">
                Email
              </label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <p role="alert" className="text-sm text-red-700">
                {invalid.email}
              </p>
            </div>
          )}
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">
              Mật khẩu
            </label>
            <div className="relative">
              <Input
                id="password"
                type={show ? "text" : "password"}
                className="pr-12"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                maxLength={mode === "register" ? 100 : undefined}
                value={mode === "login" ? loginPassword : registerPassword}
                onChange={(event) =>
                  mode === "login"
                    ? setLoginPassword(event.target.value)
                    : setRegisterPassword(event.target.value)
                }
                required
                minLength={mode === "register" ? 8 : undefined}
              />
              <button
                type="button"
                aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute inset-y-0 right-3"
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p role="alert" className="text-sm text-red-700">
              {invalid.password}
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full bg-sky-600 text-white hover:bg-sky-700"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </Button>
        </form>
      </div>
    </main>
  );
}
