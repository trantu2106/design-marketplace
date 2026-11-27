import { type FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentAccount, login, register } from "@/services/authService";
import type { AuthResponse } from "@/types/auth";

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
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
      navigate(
        roleName === "ADMIN" ? "/admin" : roleName === "EMPLOYEE" ? "/employee" : "/",
        { replace: true }
      );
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
      const auth = mode === "login"
        ? await login({ username: loginUsername, password: loginPassword })
        : await register({
            username: registerUsername,
            password: registerPassword,
            email: email || undefined,
            fullName: fullName || undefined,
          });

      saveAuth(auth);
      const roleName = auth.account.roleName?.toUpperCase();
      navigate(
        roleName === "ADMIN" ? "/admin" : roleName === "EMPLOYEE" ? "/employee" : "/",
        { replace: true }
      );
    } catch (requestError: unknown) {
      const message =
        typeof requestError === "object"
        && requestError !== null
        && "response" in requestError
        && typeof requestError.response === "object"
        && requestError.response !== null
        && "data" in requestError.response
        && typeof requestError.response.data === "object"
        && requestError.response.data !== null
        && "message" in requestError.response.data
        && typeof requestError.response.data.message === "string"
          ? requestError.response.data.message
          : "Không thể kết nối máy chủ";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link to="/" className="mb-6 block text-xl font-bold">
          Design<span className="text-sky-600">Market</span>
        </Link>

        <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm font-semibold ${mode === "login" ? "bg-white shadow-sm" : "text-slate-500"}`}
            onClick={() => setMode("login")}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm font-semibold ${mode === "register" ? "bg-white shadow-sm" : "text-slate-500"}`}
            onClick={() => setMode("register")}
          >
            Đăng ký
          </button>
        </div>

        <form className="space-y-4" onSubmit={submit}>
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-sm font-medium">Họ tên</label>
              <Input value={fullName} onChange={(event) => setFullName(event.target.value)} />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">Tên đăng nhập</label>
            <Input
              value={mode === "login" ? loginUsername : registerUsername}
              onChange={(event) => mode === "login"
                ? setLoginUsername(event.target.value)
                : setRegisterUsername(event.target.value)}
              required
            />
          </div>
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-sm font-medium">Email</label>
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium">Mật khẩu</label>
            <Input
              type="password"
              value={mode === "login" ? loginPassword : registerPassword}
              onChange={(event) => mode === "login"
                ? setLoginPassword(event.target.value)
                : setRegisterPassword(event.target.value)}
              required
              minLength={mode === "register" ? 8 : undefined}
            />
          </div>

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          <Button type="submit" className="w-full bg-sky-600 text-white hover:bg-sky-700" disabled={isSubmitting}>
            {isSubmitting ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </Button>
        </form>
      </div>
    </main>
  );
}
