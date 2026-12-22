import axios from "axios";
import type { AccountResponse } from "@/types/auth";
export function account() {
  try {
    return localStorage.getItem("accessToken")
      ? (JSON.parse(localStorage.getItem("account") || "null") as AccountResponse)
      : null;
  } catch {
    return null;
  }
}
const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
export const money = (n: number) => currency.format(n);
export const date = (s: string | null) =>
  s
    ? new Date(s).toLocaleString("vi-VN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export const mime = (s?: string | null) =>
  s
    ? ((
        {
          "application/zip": "ZIP",
          "application/x-zip-compressed": "ZIP",
          "image/jpeg": "JPG",
          "application/octet-stream": "Tệp nhị phân",
          "image/vnd.adobe.photoshop": "PSD",
        } as Record<string, string>
      )[s] ?? s.split("/").pop()?.toUpperCase())
    : "Chưa xác định";
export function apiError(e: unknown, fallback = "Không thể thực hiện thao tác. Vui lòng thử lại.") {
  const msg = axios.isAxiosError(e) ? e.response?.data?.message : e instanceof Error ? e.message : null;
  return typeof msg === "string" && /[À-ỹ]/.test(msg) ? msg : fallback;
}
export function notify(message: string, error = false) {
  window.dispatchEvent(new CustomEvent("market-toast", { detail: { message, error } }));
}
export function formatFileSize(value: number | null) {
  if (value === null || !Number.isFinite(value) || value < 0) return "Chưa có thông tin";
  if (value < 1000) return `${value} B`;

  const units = ["KB", "MB", "GB", "TB"];
  let size = value;
  let unitIndex = -1;
  do {
    size /= 1000;
    unitIndex += 1;
  } while (size >= 1000 && unitIndex < units.length - 1);

  return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(size)} ${units[unitIndex]}`;
}
