import { useSearchParams } from "react-router-dom";
export function useList() {
  const [params, set] = useSearchParams();
  const page = Math.max(0, Number.parseInt(params.get("page") || "1") - 1 || 0);
  const size = [10, 20, 50].find((n) => String(n) === params.get("size")) ?? 10;
  function update(changes: Record<string, string | number | undefined>) {
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value == null || value === "") next.delete(key);
      else next.set(key, String(value));
    }
    set(next);
  }
  return {
    params,
    page,
    size,
    update,
    reset: () => set({}),
    setPage: (i: number) => update({ page: i ? i + 1 : undefined }),
  };
}
