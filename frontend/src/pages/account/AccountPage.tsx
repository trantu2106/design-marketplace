import axios from "axios";
import {  UserRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCurrentAccount, updateCurrentAccount } from "@/services/authService";
import type { AccountResponse } from "@/types/auth";
import "./AccountPage.css";

type Gender = "MALE" | "FEMALE" | "OTHER";

interface ProfileForm {
    username: string;
    fullName: string;
    email: string;
    phone: string;
    gender: Gender | "";
    day: string;
    month: string;
    year: string;
}

const emptyForm: ProfileForm = {
    username: "",
    fullName: "",
    email: "",
    phone: "",
    gender: "",
    day: "",
    month: "",
    year: "",
};

const getApiErrorMessage = (error: unknown) => {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? "Không thể lưu thông tin tài khoản.";
    }
    return "Không thể lưu thông tin tài khoản.";
};

const getDateParts = (date: string | null) => {
    if (!date) return { day: "", month: "", year: "" };
    const [year, month, day] = date.split("-");
    return { day, month, year };
};

export function AccountPage() {
    const navigate = useNavigate();
    const [account, setAccount] = useState<AccountResponse | null>(null);
    const [form, setForm] = useState<ProfileForm>(emptyForm);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        let isMounted = true;
        getCurrentAccount()
            .then((currentAccount) => {
                if (!isMounted) return;
                setAccount(currentAccount);
                setForm({
                    username: currentAccount.username,
                    fullName: currentAccount.fullName ?? "",
                    email: currentAccount.email ?? "",
                    phone: currentAccount.phone ?? "",
                    gender: currentAccount.gender ?? "",
                    ...getDateParts(currentAccount.dateOfBirth),
                });
            })
            .catch((error: unknown) => {
                if (isMounted) setErrorMessage(getApiErrorMessage(error));
            })
            .finally(() => {
                if (isMounted) setIsLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const updateForm = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
        setForm((current) => ({ ...current, [key]: value }));
        setMessage("");
        setErrorMessage("");
    };

    const daysInMonth = form.month && form.year
        ? new Date(Number(form.year), Number(form.month), 0).getDate()
        : 31;
    const selectedDay = Number(form.day);
    const validDay = selectedDay > 0 && selectedDay <= daysInMonth ? form.day : "";
    const currentYear = new Date().getFullYear();

    const handleSave = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!account) return;
        if ((form.day || form.month || form.year) && !(validDay && form.month && form.year)) {
            setErrorMessage("Vui lòng chọn đầy đủ ngày, tháng và năm sinh.");
            return;
        }

        setIsSaving(true);
        setMessage("");
        setErrorMessage("");
        try {
            const dateOfBirth = validDay && form.month && form.year
                ? `${form.year}-${form.month.padStart(2, "0")}-${validDay.padStart(2, "0")}`
                : null;
            const response = await updateCurrentAccount({
                username: form.username.trim(),
                fullName: form.fullName.trim() || null,
                email: form.email.trim() || null,
                phone: form.phone.trim() || null,
                gender: form.gender || null,
                dateOfBirth,
            });

            localStorage.setItem("accessToken", response.accessToken);
            localStorage.setItem("account", JSON.stringify(response.account));
            setAccount(response.account);
            setForm({
                username: response.account.username,
                fullName: response.account.fullName ?? "",
                email: response.account.email ?? "",
                phone: response.account.phone ?? "",
                gender: response.account.gender ?? "",
                ...getDateParts(response.account.dateOfBirth),
            });
            setMessage("Đã lưu thông tin tài khoản.");
        } catch (error) {
            setErrorMessage(getApiErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <main className="account-page min-h-screen bg-slate-50">
            <Header
                onSearch={() => navigate("/")}
                onSelectCategory={() => navigate("/")}
            />
            <section className="account-page-container">
                <div>
                    <h1 className="account-profile-title">Thông tin tài khoản</h1>
                </div>

                {isLoading ? (
                    <div className="account-profile-card p-8" role="status">
                        <div className="mb-8 h-16 w-64 animate-pulse bg-slate-100" />
                        <div className="space-y-6">
                            {[1, 2, 3, 4].map((item) => (
                                <div key={item} className="grid gap-3 sm:grid-cols-[170px_1fr]">
                                    <div className="h-4 w-24 animate-pulse bg-slate-100" />
                                    <div className="h-11 max-w-xl animate-pulse bg-slate-100" />
                                </div>
                            ))}
                        </div>
                    </div>
                ) : errorMessage && !account ? (
                    <div className="account-profile-card p-8 text-center" role="alert">
                        <p className="font-semibold text-red-700">Không tải được thông tin</p>
                        <p className="mt-2 text-sm text-slate-600">{errorMessage}</p>
                    </div>
                ) : account ? (
                    <form
                        className="account-profile-card"
                        onSubmit={handleSave}
                    >
                        <div className="account-profile-card-header">
                            <div className="account-profile-avatar">
                                <UserRound className="size-7" />
                            </div>
                            <div>
                                <h2 className="font-semibold text-slate-900">Hồ sơ cá nhân</h2>
                            </div>
                        </div>

                        <div className="account-profile-fields">
                            <div className="account-profile-row">
                                <label htmlFor="username" className="account-profile-label">
                                    Tên đăng nhập
                                </label>
                                <Input
                                    id="username"
                                    value={form.username}
                                    onChange={(event) => updateForm("username", event.target.value)}
                                    disabled={!account.usernameChangeAvailable}
                                    minLength={3}
                                    maxLength={50}
                                    required
                                    className="account-profile-input"
                                />
                            </div>

                            <div className="account-profile-row">
                                <label htmlFor="fullName" className="account-profile-label">
                                    Họ và tên
                                </label>
                                <Input
                                    id="fullName"
                                    value={form.fullName}
                                    onChange={(event) => updateForm("fullName", event.target.value)}
                                    maxLength={100}
                                    placeholder="Nhập họ và tên"
                                    className="account-profile-input"
                                />
                            </div>

                            <div className="account-profile-row">
                                <label htmlFor="email" className="account-profile-label">Email</label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={form.email}
                                    onChange={(event) => updateForm("email", event.target.value)}
                                    placeholder="Nhập địa chỉ email"
                                    className="account-profile-input"
                                />
                            </div>

                            <div className="account-profile-row">
                                <label htmlFor="phone" className="account-profile-label">Số điện thoại</label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={form.phone}
                                    onChange={(event) => updateForm("phone", event.target.value)}
                                    maxLength={20}
                                    placeholder="Nhập số điện thoại"
                                    className="account-profile-input"
                                />
                            </div>

                            <div className="account-profile-row">
                                <span className="account-profile-label" id="gender-label">
                                    Giới tính
                                </span>
                                <div className="account-profile-gender" role="group" aria-labelledby="gender-label">
                                    {([
                                        ["MALE", "Nam"],
                                        ["FEMALE", "Nữ"],
                                        ["OTHER", "Khác"],
                                    ] as const).map(([value, label]) => (
                                        <label key={value}>
                                            <input
                                                type="radio"
                                                name="gender"
                                                value={value}
                                                checked={form.gender === value}
                                                onChange={() => updateForm("gender", value)}
                                            />
                                            {label}
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="account-profile-row">
                                <label className="account-profile-label">
                                    Ngày sinh
                                   
                                </label>
                                <div className="account-profile-dates">
                                    {[
                                        {
                                            label: "Ngày",
                                            value: validDay,
                                            onChange: (value: string) => updateForm("day", value),
                                            options: Array.from({ length: daysInMonth }, (_, index) => String(index + 1)),
                                        },
                                        {
                                            label: "Tháng",
                                            value: form.month,
                                            onChange: (value: string) => {
                                                updateForm("month", value);
                                                if (Number(form.day) > new Date(Number(form.year || currentYear), Number(value), 0).getDate()) {
                                                    updateForm("day", "");
                                                }
                                            },
                                            options: Array.from({ length: 12 }, (_, index) => String(index + 1)),
                                        },
                                        {
                                            label: "Năm",
                                            value: form.year,
                                            onChange: (value: string) => {
                                                updateForm("year", value);
                                                if (form.month && Number(form.day) > new Date(Number(value), Number(form.month), 0).getDate()) {
                                                    updateForm("day", "");
                                                }
                                            },
                                            options: Array.from({ length: currentYear - 1899 }, (_, index) => String(currentYear - index)),
                                        },
                                    ].map((select) => (
                                        <div key={select.label}>
                                            <select
                                                aria-label={select.label}
                                                value={select.value}
                                                onChange={(event) => select.onChange(event.target.value)}
                                                className="account-profile-select"
                                            >
                                                <option value="">{select.label}</option>
                                                {select.options.map((option) => (
                                                    <option key={option} value={option}>
                                                        {option}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="account-profile-save-section">
                            <div className="account-profile-save-row">
                                <span aria-hidden="true" />
                                <div>
                                    <Button
                                        type="submit"
                                        disabled={isSaving}
                                        className="account-profile-save"
                                    >
                                        {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
                                    </Button>
                                    {message && <p className="text-sm font-medium text-green-700" role="status">{message}</p>}
                                    {errorMessage && <p className="text-sm font-medium text-red-600" role="alert">{errorMessage}</p>}
                                </div>
                            </div>
                        </div>
                    </form>
                ) : null}
            </section>
        </main>
    );
}
