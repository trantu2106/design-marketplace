import { Button } from "@/components/ui/button";
import { useList } from "@/hooks/useList";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import Pagination from "@/components/products/ProductPagination";

export function DateRangeFields({
  from,
  to,
  required = false,
}: {
  from?: string;
  to?: string;
  required?: boolean;
}) {
  return (
    <div className="filter-dates">
      <label>
        Từ <input type="date" name="from" required={required} defaultValue={from} />
      </label>
      <label>
        Đến <input type="date" name="to" required={required} defaultValue={to} />
      </label>
    </div>
  );
}

export function Filters({
  children,
  placeholder = "Tìm kiếm",
}: {
  children?: ReactNode;
  placeholder?: string;
}) {
  const { params, update, reset } = useList();
  return (
    <form
      className="filters"
      key={params.toString()}
      onSubmit={(e) => {
        e.preventDefault();
        update(
          Object.fromEntries(Array.from(new FormData(e.currentTarget), ([k, v]) => [k, String(v).trim()])),
        );
      }}
    >
      <input
        name="keyword"
        aria-label={placeholder}
        placeholder={placeholder}
        defaultValue={params.get("keyword") || ""}
      />
      {children}
      <div className="filter-actions">
        <Button type="submit">
          <Search />
          Tìm kiếm
        </Button>
        <Button
          variant="outline"
          type="button"
          onClick={(e) => {
            e.currentTarget.form?.reset();
            reset();
          }}
        >
          Xóa lọc
        </Button>
      </div>
    </form>
  );
}

export function SelectFilter({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: Record<string, string>;
}) {
  const { params, update } = useList();
  return (
    <select
      key={params.toString() + Object.keys(options).join(",")}
      name={name}
      aria-label={label}
      defaultValue={params.get(name) || ""}
      onChange={(e) => {
        const form = e.currentTarget.form;
        if (form) form.requestSubmit();
        else update({ [name]: e.target.value });
      }}
    >
      <option value="">{label}</option>
      {Object.entries(options).map(([key, text]) => (
        <option value={key} key={key}>
          {text}
        </option>
      ))}
    </select>
  );
}
export function Pages({ data }: { data: { totalPages: number; totalElements: number } }) {
  const { page, setPage, size, update } = useList();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span>{data.totalElements} kết quả</span>
      {data.totalPages > 1 && (
        <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />
      )}
      <select aria-label="Số dòng mỗi trang" value={size} onChange={(e) => update({ size: e.target.value })}>
        {[10, 20, 50].map((n) => (
          <option key={n} value={n}>
            {n} dòng
          </option>
        ))}
      </select>
    </div>
  );
}
