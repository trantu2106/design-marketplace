import { CircleHelp } from "lucide-react";

export function UnavailableModulePage({
    title,
    description,
    columns = [],
    summaryCards = [],
}: {
    title: string;
    description: string;
    columns?: string[];
    summaryCards?: string[];
}) {
    return (
        <div className="space-y-5">
            <header>
                <h1 className="text-xl font-bold text-slate-900">{title}</h1>
                <p className="mt-1 text-sm text-slate-500">{description}</p>
            </header>
            {summaryCards.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {summaryCards.map((label) => (
                        <div key={label} className="border border-slate-200 bg-white p-4">
                            <p className="text-xs font-medium text-slate-500">{label}</p>
                            <p className="mt-2 text-2xl font-bold text-slate-300">—</p>
                        </div>
                    ))}
                </div>
            )}
            <section className="border border-slate-200 bg-white">
                <p className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <CircleHelp className="size-4 shrink-0" />
                    Chưa kết nối API; chưa có dữ liệu hoặc thao tác quản lý khả dụng.
                </p>
                {columns.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                                <tr>
                                    {columns.map((column) => <th key={column} className="px-4 py-3">{column}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                                        {title} sẽ hiển thị tại đây khi API được triển khai.
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="grid min-h-56 place-items-center p-8 text-center">
                        <p className="max-w-md text-sm leading-6 text-slate-500">
                            {title} sẽ hiển thị tại đây khi API được triển khai.
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}
