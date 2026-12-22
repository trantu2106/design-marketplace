import { date as formatCreatedAt, apiError as getErrorMessage } from "@/lib/market";
import { roles } from "@/lib/status";
import { Filters, SelectFilter } from "@/components/common/ListTools";
import { Modal } from "@/components/common/Feedback";
import { notify, account } from "@/lib/market";
import { Pages } from "@/components/common/ListTools";
import { Skeleton } from "@/components/common/Feedback";
import { useList } from "@/hooks/useList";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKeyhole, LockKeyholeOpen, Pencil } from "lucide-react";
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

function UserStatus({ status }: { status: string | null }) {
  const normalizedStatus = status?.toUpperCase();
  const appearance =
    normalizedStatus === "ACTIVE"
      ? "bg-green-50 text-green-700"
      : normalizedStatus === "LOCKED" || normalizedStatus === "DISABLED"
        ? "bg-red-50 text-red-700"
        : "bg-slate-100 text-slate-700";
  const label =
    normalizedStatus === "ACTIVE"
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
  const appearance =
    role === "ADMIN"
      ? "bg-purple-50 text-purple-700"
      : role === "EMPLOYEE"
        ? "bg-blue-50 text-blue-700"
        : "bg-slate-100 text-slate-700";

  return (
    <span className={`inline-flex px-2 py-1 text-xs font-medium ${appearance}`}>
      {roles[role as keyof typeof roles] || "—"}
    </span>
  );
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
  const { page, size, params } = useList();
  const keyword = params.get("keyword") || undefined,
    role = params.get("role") || undefined,
    status = params.get("status") || undefined,
    sort = params.get("sort") || undefined;
  const [confirm, setConfirm] = useState<{ id: number; locked: boolean; username: string }>();
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<AdminUserUpdate | null>(null);
  const queryClient = useQueryClient();
  const usersQuery = useQuery({
    queryKey: ["admin-users", page, size, keyword, role, status, sort],
    queryFn: () =>
      getAdminUsers({
        page,
        size,
        keyword,
        role,
        status,
        sort,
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
      notify("Đã cập nhật tài khoản");
      setConfirm(undefined);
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
      notify("Đã cập nhật tài khoản");
      setConfirm(undefined);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-user", updatedUser.id] }),
      ]);
    },
  });

  const handleUpdate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (editForm) updateMutation.mutate(editForm);
  };

  const handleLockChange = (id: number, locked: boolean, username: string) => {
    setConfirm({ id, locked, username });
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
      </header>
      <Filters placeholder="Tên, email, số điện thoại">
        <SelectFilter name="role" label="Vai trò" options={roles} />
        <SelectFilter
          name="status"
          label="Trạng thái"
          options={{ ACTIVE: "Hoạt động", LOCKED: "Đã khóa", DISABLED: "Vô hiệu hóa" }}
        />
        <SelectFilter name="sort" label="Mới nhất" options={{ "createdAt,asc": "Cũ nhất" }} />
      </Filters>
      {confirm && (
        <Modal
          title={confirm.locked ? "Khóa tài khoản?" : "Mở khóa tài khoản?"}
          close={() => {
            if (!lockMutation.isPending) setConfirm(undefined);
          }}
        >
          <p>
            Xác nhận {confirm.locked ? "khóa" : "mở khóa"} tài khoản {confirm.username}?
          </p>
          {lockMutation.isError && (
            <p role="alert">{getErrorMessage(lockMutation.error, "Thao tác thất bại")}</p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" disabled={lockMutation.isPending} onClick={() => setConfirm(undefined)}>
              Hủy
            </Button>
            <Button
              variant={confirm.locked ? "danger" : "success"}
              disabled={lockMutation.isPending}
              onClick={() => lockMutation.mutate({ id: confirm.id, locked: confirm.locked })}
            >
              {lockMutation.isPending ? "Đang xử lý…" : "Xác nhận"}
            </Button>
          </div>
        </Modal>
      )}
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
        <Skeleton />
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
                        <span
                          aria-hidden
                          className="mr-2 inline-grid size-8 place-items-center rounded-full bg-sky-50 text-sky-700"
                        >
                          {(user.fullName || user.username)[0]}
                        </span>
                        {user.fullName || user.username}
                      </p>
                      {user.fullName && <p className="mt-1 text-xs text-slate-500">@{user.username}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.email || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{user.phone || "—"}</td>
                    <td className="px-4 py-3">
                      <UserRole roleName={user.roleName} />
                    </td>
                    <td className="px-4 py-3">
                      <UserStatus status={user.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatCreatedAt(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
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
                          variant={user.status === "LOCKED" ? "success" : "danger"}
                          size="sm"
                          disabled={
                            user.id === account()?.id ||
                            lockMutation.isPending ||
                            user.status?.toUpperCase() === "DISABLED"
                          }
                          onClick={() =>
                            handleLockChange(user.id, user.status?.toUpperCase() !== "LOCKED", user.username)
                          }
                        >
                          {user.status?.toUpperCase() === "LOCKED" ? (
                            <LockKeyholeOpen className="size-4" aria-hidden="true" />
                          ) : (
                            <LockKeyhole className="size-4" aria-hidden="true" />
                          )}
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
          <Pages data={usersQuery.data} />
        </>
      ) : null}
      {selectedUserId !== null && (
        <Modal
          title="Chi tiết tài khoản"
          close={() => {
            if (!updateMutation.isPending) setSelectedUserId(null);
          }}
          wide
        >
          {detailQuery.isLoading ? (
            <p className="py-8 text-sm text-slate-500" role="status">
              Đang tải chi tiết...
            </p>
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
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        dateOfBirth: event.target.value || null,
                      })
                    }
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
                <div>
                  <dt className="text-slate-500">Tên đăng nhập</dt>
                  <dd className="mt-1 font-medium">{detailQuery.data.username}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Email</dt>
                  <dd className="mt-1 font-medium">{detailQuery.data.email || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Số điện thoại</dt>
                  <dd className="mt-1 font-medium">{detailQuery.data.phone || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Ngày sinh</dt>
                  <dd className="mt-1 font-medium">{detailQuery.data.dateOfBirth || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Giới tính</dt>
                  <dd className="mt-1 font-medium">{detailQuery.data.gender || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Địa chỉ</dt>
                  <dd className="mt-1 font-medium">{detailQuery.data.address || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Ngày tạo</dt>
                  <dd className="mt-1 font-medium">{formatCreatedAt(detailQuery.data.createdAt)}</dd>
                </div>
              </dl>
              <footer className="mt-6 flex justify-end gap-2">
                {detailQuery.data.status?.toUpperCase() !== "DISABLED" && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={lockMutation.isPending}
                    onClick={() =>
                      handleLockChange(
                        detailQuery.data!.id,
                        detailQuery.data!.status?.toUpperCase() !== "LOCKED",
                        detailQuery.data!.username,
                      )
                    }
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
        </Modal>
      )}{" "}
    </div>
  );
}
