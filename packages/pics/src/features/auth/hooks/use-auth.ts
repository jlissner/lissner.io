import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { apiFetch } from "@/api";

interface AuthUser {
  id: number;
  email: string;
  isAdmin: boolean;
}

export function useAuth() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["auth", "session"],
    queryFn: async () => {
      const meRes = await apiFetch("/auth/me");
      if (meRes.status === 401) return null;
      if (!meRes.ok) {
        throw new Error("Failed to check session");
      }
      return (await meRes.json()) as AuthUser;
    },
    retry: false,
  });

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["auth"] });
  }, [queryClient]);

  const logout = useCallback(async () => {
    const res = await apiFetch("/auth/logout", { method: "POST" });
    if (!res.ok) {
      throw new Error("Could not log out");
    }
    await queryClient.invalidateQueries({ queryKey: ["auth"] });
  }, [queryClient]);

  const user = query.data ?? null;
  const loading = query.isLoading;
  const error = query.isError;

  return { user, loading, error, logout, refresh };
}
