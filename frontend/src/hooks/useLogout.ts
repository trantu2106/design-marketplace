import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
export function useLogout() {
  const client = useQueryClient();
  const navigate = useNavigate();
  return () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("account");
    client.clear();
    navigate("/auth", { replace: true });
  };
}
