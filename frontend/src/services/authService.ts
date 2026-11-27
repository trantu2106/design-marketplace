import api from "@/lib/axios";
import type {
  AccountResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
} from "@/types/auth";

export interface AccountProfileUpdateRequest {
  username: string;
  email: string | null;
  phone: string | null;
  fullName: string | null;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  dateOfBirth: string | null;
}

export const login = async (request: LoginRequest): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/auth/login", request);
  return response.data;
};

export const register = async (
  request: RegisterRequest,
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>("/auth/register", request);
  return response.data;
};

export const getCurrentAccount = async (): Promise<AccountResponse> => {
  const response = await api.get<AccountResponse>("/auth/me");
  return response.data;
};

export const updateCurrentAccount = async (
  request: AccountProfileUpdateRequest,
): Promise<AuthResponse> => {
  const response = await api.put<AuthResponse>("/auth/me", request);
  return response.data;
};
