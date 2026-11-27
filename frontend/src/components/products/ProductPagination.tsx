
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProductPaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
}

export default function ProductPagination({
    currentPage,
    totalPages,
    onPageChange,
}: ProductPaginationProps) {
    if (totalPages <= 1) return null;

    return (
        <div className="mt-10 flex items-center justify-center gap-3">
            <Button
                variant="outline"
                size="icon"
                disabled={currentPage === 0}
                onClick={() => onPageChange(currentPage - 1)}
                aria-label="Trang trước"
            >
                <ChevronLeft className="size-4" />
            </Button>

            <span className="text-sm text-slate-600">
                Trang <strong>{currentPage + 1}</strong> / {totalPages}
            </span>

            <Button
                variant="outline"
                size="icon"
                disabled={currentPage >= totalPages - 1}
                onClick={() => onPageChange(currentPage + 1)}
                aria-label="Trang sau"
            >
                <ChevronRight className="size-4" />
            </Button>
        </div>
    );
}
