import { ChevronDown, Loader2, Menu } from "lucide-react";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useCategories } from "@/hooks/useCategories";

interface CategoryDropdownProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectCategory: (categoryId: number | undefined) => void;
}

export default function CategoryDropdown({
    open,
    onOpenChange,
    onSelectCategory,
}: CategoryDropdownProps) {
    const handleCategorySelect = (categoryId: number | undefined) => {
        onSelectCategory(categoryId);
        onOpenChange(false);
    }
    const { data, isLoading, isError, refetch } = useCategories({
        page: 0,
        size: 50,
        status: "ACTIVE",
    });

    return (
        <DropdownMenu open={open} onOpenChange={onOpenChange}>
            <DropdownMenuTrigger
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-3 text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-sky-500/30 xl:h-11 xl:rounded-xl xl:px-4"
                aria-label="Mở danh mục"
                aria-expanded={open}
            >
                <Menu className="h-4 w-4" />
                <span className="hidden xl:inline">Danh mục</span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 xl:inline" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="start" className="w-64">
                {isLoading && (
                    <div className="flex items-center justify-center gap-2 p-4">
                        <Loader2 className="size-4 animate-spin" />
                        Đang tải danh mục...
                    </div>
                )}

                {isError && (
                    <div className="p-4 text-sm text-destructive" role="alert">
                        <p>Không thể tải danh mục.</p>
                        <button
                            type="button"
                            className="mt-2 font-medium underline"
                            onClick={() => void refetch()}
                        >
                            Thử lại
                        </button>
                    </div>
                )}

                {data?.content.map((category) => (
                    <DropdownMenuItem
                        key={category.id}
                        className="flex w-full cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-sky-300 hover:bg-sky-50 focus:border-sky-300 focus:bg-sky-50 focus:text-sky-700"
                        onClick={() =>
                            handleCategorySelect(category.id)}
                    >
                        <span>{category.name}</span>
                        <ChevronDown className="size-3.5 -rotate-90 text-slate-400" />
                    </DropdownMenuItem>
                ))}

                {!isLoading && !isError && data?.content.length === 0 && (
                    <div className="p-4 text-sm text-muted-foreground">
                        Chưa có danh mục nào.
                    </div>
                )}
            </DropdownMenuContent>
        </DropdownMenu>

    );
}