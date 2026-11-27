import api from "@/lib/axios";
import type { PageResponse } from "@/types/category";

export interface AdminUser {
    id: number;
    username: string;
    fullName: string | null;
    email: string | null;
    phone: string | null;
    roleName: string | null;
    status: string | null;
    createdAt: string | null;
}

export interface AdminUserDetail extends AdminUser {
    address: string | null;
    dateOfBirth: string | null;
    gender: string | null;
    updatedAt: string | null;
}

export interface AdminUserUpdate {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    dateOfBirth: string | null;
    gender: string;
}

export async function getAdminUsers(params: {
    keyword?: string;
    page: number;
    size: number;
}): Promise<PageResponse<AdminUser>> {
    const response = await api.get<PageResponse<AdminUser>>("/admin/users", { params });
    return response.data;
}

export async function getAdminUser(id: number): Promise<AdminUserDetail> {
    const response = await api.get<AdminUserDetail>(`/admin/users/${id}`);
    return response.data;
}

export async function updateAdminUser(id: number, update: AdminUserUpdate): Promise<AdminUserDetail> {
    const response = await api.put<AdminUserDetail>(`/admin/users/${id}`, update);
    return response.data;
}

export async function setAdminUserLocked(id: number, locked: boolean): Promise<AdminUserDetail> {
    const action = locked ? "lock" : "unlock";
    const response = await api.patch<AdminUserDetail>(`/admin/users/${id}/${action}`);
    return response.data;
}
