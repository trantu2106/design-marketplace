import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKeyhole, LockKeyholeOpen, Pencil, Search, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    getAdminUser,
    getAdminUsers,
    setAdminUserLocked,
    updateAdminUser,
    type AdminUserDetail,
    type AdminUserUpdate,
} from "@/services/adminUserService";

function getErrorMessage(error: unknown, fallback: string) {
    if (axios.isAxiosError<{ message?: string }>(error)) {
        return error.response?.data?.message ?? fallback;
    }
    return error instanceof Error ? error.message : fallback;
}

function formatCreatedAt(value: string | null) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : new Intl.DateTimeFormat("vi-VN").format(date);
}

function UserStatus({ status }: { status: string | null }) {
    const normalizedStatus = status?.toUpperCase();
    const appearance = normalizedStatus === "ACTIVE"
        ? "bg-green-50 text-green-700"
        : normalizedStatus === "LOCKED" || normalizedStatus === "DISABLED"
            ? "bg-red-50 text-red-700"
            : "bg-slate-100 text-slate-700";
    const label = normalizedStatus === "ACTIVE"
        ? "Hoạt động"
        : normalizedStatus === "LOCKED"
            ? "Đã khóa"
            : normalizedStatus === "DISABLED"
                ? "Đã vô hiệu hóa"
                : status || "Chưa cập nhật";

    return <span className={`inline-flex px-2 py-1 text-xs font-medium ${appearance}`}>{label}</span>;
}

function UserRole({ roleName }: { roleName: string | null }) {
    const role = roleName?.toUpperCase();
    const appearance = role === "ADMIN"
        ? "bg-purple-50 text-purple-700"
        : role === "EMPLOYEE"
            ? "bg-blue-50 text-blue-700"
            : "bg-slate-100 text-slate-700";

    return <span className={`inline-flex px-2 py-1 text-xs font-medium ${appearance}`}>{role || "—"}</span>;
}

function emptyForm(user: AdminUserDetail): AdminUserUpdate {
    return {
        fullName: user.fullName ?? "",
        email: user.email ?? "",
        phone: user.phone ?? "",
        address: user.address ?? "",
        dateOfBirth: user.dateOfBirth,
        gender: user.gender ?? "",
    };
}

export function AdminUsersPage() {
    const [page, setPage] = useState(0);
    const [searchInput, setSearchInput] = useState("");
    const [keyword, setKeyword] = useState("");
    const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState<AdminUserUpdate | null>(null);
    const queryClient = useQueryClient();
    const usersQuery = useQuery({
        queryKey: ["admin-users", page, keyword],
        queryFn: () => getAdminUsers({
            page,
            size: 10,
            keyword: keyword || undefined,
        }),
    });
    const detailQuery = useQuery({
        queryKey: ["admin-user", selectedUserId],
        queryFn: () => getAdminUser(selectedUserId!),
        enabled: selectedUserId !== null,
    });
    const updateMutation = useMutation({
        mutationFn: (update: AdminUserUpdate) => updateAdminUser(selectedUserId!, update),
        onSuccess: async (updatedUser) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
                queryClient.invalidateQueries({ queryKey: ["admin-user", updatedUser.id] }),
            ]);
            setIsEditing(false);
        },
    });
    const lockMutation = useMutation({
        mutationFn: ({ id, locked }: { id: number; locked: boolean }) => setAdminUserLocked(id, locked),
        onSuccess: async (updatedUser) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
                queryClient.invalidateQueries({ queryKey: ["admin-user", updatedUser.id] }),
            ]);
        },
    });

    const handleSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setPage(0);
        setKeyword(searchInput.trim());
    };

    const handleUpdate = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (editForm) updateMutation.mutate(editForm);
    };

    const handleLockChange = (id: number, locked: boolean, username: string) => {
        const action = locked ? "khóa" : "mở khóa";
        if (window.confirm(`Bạn có chắc muốn ${action} tài khoản "${username}"?`)) {
            lockMutation.mutate({ id, locked });
        }
    };

    return (
        <div className="space-y-5">
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-xl font-bold text-slate-900">Quản lý người dùng</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Xem vai trò, cập nhật hồ sơ và quản lý trạng thái tài khoản.
                    </p>
                </div>
                <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md">
                    <Input
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="Tìm tên, email hoặc số điện thoại"
                        aria-label="Tìm người dùng"
                    />
                    <Button type="submit" variant="outline" aria-label="Tìm kiếm">
                        <Search className="size-4" />
                        Tìm
                    </Button>
                </form>
            </header>

            {(usersQuery.isError || updateMutation.isError || lockMutation.isError) && (
                <div className="border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">
                    <p>
                        {usersQuery.isError
                            ? getErrorMessage(usersQuery.error, "Không thể tải danh sách người dùng.")
                            : updateMutation.isError
                                ? getErrorMessage(updateMutation.error, "Không thể cập nhật tài khoản.")
                                : getErrorMessage(lockMutation.error, "Không thể thay đổi trạng thái tài khoản.")}
                    </p>
                    {usersQuery.isError && (
                        <button
                            type="button"
                            className="mt-2 font-semibold underline"
                            onClick={() => void usersQuery.refetch()}
                        >
                            Thử lại
                        </button>
                    )}
                </div>
            )}

            {usersQuery.isLoading ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500" role="status">
                    Đang tải danh sách người dùng...
                </p>
            ) : usersQuery.data?.empty ? (
                <p className="border border-slate-200 bg-white p-6 text-sm text-slate-500">
                    Không tìm thấy người dùng.
                </p>
            ) : usersQuery.data ? (
                <>
                    <div className="overflow-x-auto border border-slate-200 bg-white">
                        <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Người dùng</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3">Số điện thoại</th>
                                    <th className="px-4 py-3">Vai trò</th>
                                    <th className="px-4 py-3">Trạng thái</th>
                                    <th className="px-4 py-3">Ngày tạo</th>
                                    <th className="px-4 py-3">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {usersQuery.data.content.map((user) => (
                                    <tr key={user.id}>
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-slate-800">
                                                {user.fullName || user.username}
                                            </p>
                                            {user.fullName && (
                                                <p className="mt-1 text-xs text-slate-500">@{user.username}</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">{user.email || "—"}</td>
                                        <td className="px-4 py-3 text-slate-600">{user.phone || "—"}</td>
                                        <td className="px-4 py-3"><UserRole roleName={user.roleName} /></td>
                                        <td className="px-4 py-3"><UserStatus status={user.status} /></td>
                                        <td className="px-4 py-3 text-slate-600">{formatCreatedAt(user.createdAt)}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        setSelectedUserId(user.id);
                                                        setIsEditing(false);
                                                        setEditForm(null);
                                                    }}
                                                >
                                                    Chi tiết
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={lockMutation.isPending || user.status?.toUpperCase() === "DISABLED"}
                                                    onClick={() => handleLockChange(
                                                        user.id,
                                                        user.status?.toUpperCase() !== "LOCKED",
                                                        user.username,
                                                    )}
                                                >
                                                    {user.status?.toUpperCase() === "LOCKED"
                                                        ? <LockKeyholeOpen className="size-4" aria-hidden="true" />
                                                        : <LockKeyhole className="size-4" aria-hidden="true" />}
                                                    {user.status?.toUpperCase() === "LOCKED"
                                                        ? "Mở khóa"
                                                        : user.status?.toUpperCase() === "DISABLED"
                                                            ? "Đã vô hiệu hóa"
                                                            : "Khóa"}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex items-center justify-between text-sm text-slate-600">
                        <span>
                            Trang {page + 1} / {Math.max(usersQuery.data.totalPages, 1)}
                            {" · "}{usersQuery.data.totalElements} tài khoản
                        </span>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={usersQuery.data.first}
                                onClick={() => setPage((current) => current - 1)}
                            >
                                Trước
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={usersQuery.data.last}
                                onClick={() => setPage((current) => current + 1)}
                            >
                                Sau
                            </Button>
                        </div>
                    </div>
                </>
            ) : null}

            {selectedUserId !== null && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedUserId(null);
                    }}
                >
                    <section
                        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="admin-user-detail-title"
                    >
                        <header className="mb-5 flex items-start justify-between gap-4">
                            <div>
                                <h2 id="admin-user-detail-title" className="text-lg font-bold text-slate-900">
                                    Chi tiết tài khoản
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Xem và chỉnh sửa thông tin hồ sơ.
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                aria-label="Đóng"
                                onClick={() => setSelectedUserId(null)}
                            >
                                <X className="size-4" />
                            </Button>
                        </header>

                        {detailQuery.isLoading ? (
                            <p className="py-8 text-sm text-slate-500" role="status">Đang tải chi tiết...</p>
                        ) : detailQuery.isError ? (
                            <div className="text-sm text-red-700" role="alert">
                                {getErrorMessage(detailQuery.error, "Không thể tải chi tiết tài khoản.")}
                            </div>
                        ) : detailQuery.data && isEditing && editForm ? (
                            <form onSubmit={handleUpdate} className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="space-y-1 text-sm font-medium text-slate-700">
                                        Tên đăng nhập
                                        <Input value={detailQuery.data.username} disabled />
                                    </label>
                                    <label className="space-y-1 text-sm font-medium text-slate-700">
                                        Họ và tên
                                        <Input
                                            value={editForm.fullName}
                                            maxLength={100}
                                            onChange={(event) => setEditForm({ ...editForm, fullName: event.target.value })}
                                        />
                                    </label>
                                    <label className="space-y-1 text-sm font-medium text-slate-700">
                                        Email
                                        <Input
                                            type="email"
                                            value={editForm.email}
                                            maxLength={100}
                                            onChange={(event) => setEditForm({ ...editForm, email: event.target.value })}
                                        />
                                    </label>
                                    <label className="space-y-1 text-sm font-medium text-slate-700">
                                        Số điện thoại
                                        <Input
                                            value={editForm.phone}
                                            maxLength={20}
                                            onChange={(event) => setEditForm({ ...editForm, phone: event.target.value })}
                                        />
                                    </label>
                                    <label className="space-y-1 text-sm font-medium text-slate-700">
                                        Ngày sinh
                                        <Input
                                            type="date"
                                            value={editForm.dateOfBirth ?? ""}
                                            onChange={(event) => setEditForm({
                                                ...editForm,
                                                dateOfBirth: event.target.value || null,
                                            })}
                                        />
                                    </label>
                                    <label className="space-y-1 text-sm font-medium text-slate-700">
                                        Giới tính
                                        <select
                                            className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                                            value={editForm.gender}
                                            onChange={(event) => setEditForm({ ...editForm, gender: event.target.value })}
                                        >
                                            <option value="">Chưa cập nhật</option>
                                            <option value="MALE">Nam</option>
                                            <option value="FEMALE">Nữ</option>
                                            <option value="OTHER">Khác</option>
                                        </select>
                                    </label>
                                </div>
                                <label className="block space-y-1 text-sm font-medium text-slate-700">
                                    Địa chỉ
                                    <Input
                                        value={editForm.address}
                                        maxLength={255}
                                        onChange={(event) => setEditForm({ ...editForm, address: event.target.value })}
                                    />
                                </label>
                                <div className="flex justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                                        Hủy
                                    </Button>
                                    <Button type="submit" disabled={updateMutation.isPending}>
                                        {updateMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
                                    </Button>
                                </div>
                            </form>
                        ) : detailQuery.data ? (
                            <>
                                <div className="mb-5 flex flex-wrap items-center gap-3">
                                    <h3 className="text-base font-semibold text-slate-900">
                                        {detailQuery.data.fullName || detailQuery.data.username}
                                    </h3>
                                    <UserRole roleName={detailQuery.data.roleName} />
                                    <UserStatus status={detailQuery.data.status} />
                                </div>
                                <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                                    <div><dt className="text-slate-500">Tên đăng nhập</dt><dd className="mt-1 font-medium">{detailQuery.data.username}</dd></div>
                                    <div><dt className="text-slate-500">Email</dt><dd className="mt-1 font-medium">{detailQuery.data.email || "—"}</dd></div>
                                    <div><dt className="text-slate-500">Số điện thoại</dt><dd className="mt-1 font-medium">{detailQuery.data.phone || "—"}</dd></div>
                                    <div><dt className="text-slate-500">Ngày sinh</dt><dd className="mt-1 font-medium">{detailQuery.data.dateOfBirth || "—"}</dd></div>
                                    <div><dt className="text-slate-500">Giới tính</dt><dd className="mt-1 font-medium">{detailQuery.data.gender || "—"}</dd></div>
                                    <div><dt className="text-slate-500">Địa chỉ</dt><dd className="mt-1 font-medium">{detailQuery.data.address || "—"}</dd></div>
                                    <div><dt className="text-slate-500">Ngày tạo</dt><dd className="mt-1 font-medium">{formatCreatedAt(detailQuery.data.createdAt)}</dd></div>
                                </dl>
                                <footer className="mt-6 flex justify-end gap-2">
                                    {detailQuery.data.status?.toUpperCase() !== "DISABLED" && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={lockMutation.isPending}
                                            onClick={() => handleLockChange(
                                                detailQuery.data!.id,
                                                detailQuery.data!.status?.toUpperCase() !== "LOCKED",
                                                detailQuery.data!.username,
                                            )}
                                        >
                                            {detailQuery.data.status?.toUpperCase() === "LOCKED" ? "Mở khóa" : "Khóa tài khoản"}
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        onClick={() => {
                                            setEditForm(emptyForm(detailQuery.data!));
                                            setIsEditing(true);
                                        }}
                                    >
                                        <Pencil className="size-4" aria-hidden="true" />
                                        Chỉnh sửa
                                    </Button>
                                </footer>
                            </>
                        ) : null}
                    </section>
                </div>
            )}
        </div>
    );
}
