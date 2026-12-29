"use client";

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Search,
} from "lucide-react";
import { csvCell, downloadCsvText } from "@/lib/download";

export interface DataTableColumn<T> {
  /** Unique id for this column. Used for sorting and CSV headers. */
  id: string;
  header: string;
  /** Plain value for search, sort and CSV. Skip it for an action-only column. */
  value?: (row: T) => string | number | null | undefined;
  /** Custom cell output. Defaults to the plain value. */
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  searchable?: boolean;
  csv?: boolean;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T, index: number) => string;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  searchPlaceholder?: string;
  /** Use this text for search instead of the column values. */
  searchText?: (row: T) => string;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  exportFileName?: string;
  /** Extra filter controls shown next to the search box. */
  toolbar?: ReactNode;
  expandedRowId?: string | null;
  renderExpandedRow?: (row: T) => ReactNode;
}

type SortDirection = "asc" | "desc";

function downloadCsv(fileName: string, header: string[], lines: string[][]) {
  downloadCsvText(fileName, header, lines, csvCell);
}

export default function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  error = null,
  emptyMessage = "No results found.",
  searchPlaceholder = "Search...",
  searchText,
  initialPageSize = 10,
  pageSizeOptions = [10, 20, 50],
  exportFileName = "export.csv",
  toolbar,
  expandedRowId = null,
  renderExpandedRow,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [sortId, setSortId] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize, sortId, sortDir]);

  const searchableColumns = useMemo(
    () => columns.filter((c) => c.searchable !== false && c.value),
    [columns],
  );

  const csvColumns = useMemo(
    () => columns.filter((c) => c.csv !== false && c.value),
    [columns],
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter((row) => {
      const text =
        searchText?.(row) ??
        searchableColumns.map((c) => String(c.value?.(row) ?? "")).join(" ");
      return text.toLowerCase().includes(query);
    });
  }, [rows, search, searchText, searchableColumns]);

  const sortedRows = useMemo(() => {
    if (!sortId) return filteredRows;
    const column = columns.find((c) => c.id === sortId);
    if (!column?.value) return filteredRows;

    const factor = sortDir === "asc" ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const av = column.value?.(a);
      const bv = column.value?.(b);
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * factor;
      }
      return (
        String(av ?? "").localeCompare(String(bv ?? ""), undefined, {
          numeric: true,
          sensitivity: "base",
        }) * factor
      );
    });
  }, [filteredRows, columns, sortId, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const startIndex = (currentPage - 1) * pageSize;
  const pageRows = sortedRows.slice(startIndex, startIndex + pageSize);
  const endIndex = Math.min(startIndex + pageSize, sortedRows.length);

  const toggleSort = (column: DataTableColumn<T>) => {
    if (column.sortable === false || !column.value) return;
    if (sortId === column.id) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
    } else {
      setSortId(column.id);
      setSortDir("asc");
    }
  };

  const handleExport = () => {
    if (csvColumns.length === 0 || sortedRows.length === 0) return;
    const header = csvColumns.map((c) => c.header);
    const lines = sortedRows.map((row) =>
      csvColumns.map((c) => String(c.value?.(row) ?? "")),
    );
    downloadCsv(exportFileName, header, lines);
  };

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0b1222]/90 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
      <div className="flex flex-col gap-3 border-b border-white/[0.06] bg-[#080e1d] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-500"
            size={15}
          />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-white/[0.08] bg-[#070d1b] py-2 pr-4 pl-10 text-sm text-white placeholder-slate-500 transition-all outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          <button
            type="button"
            onClick={handleExport}
            disabled={sortedRows.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0e172c] px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-white/15 hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
        </div>
      ) : error ? (
        <div className="px-4 py-10 text-center text-sm text-red-400">
          {error}
        </div>
      ) : sortedRows.length === 0 ? (
        <div className="px-4 py-16 text-center text-sm text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="border-b border-white/[0.06] bg-[#080e1d]">
                <tr>
                  {columns.map((column) => {
                    const canSort =
                      column.sortable !== false && Boolean(column.value);
                    const isSorted = sortId === column.id;
                    return (
                      <th
                        key={column.id}
                        scope="col"
                        className={`px-4 py-3.5 text-[11px] font-semibold tracking-[0.12em] whitespace-nowrap text-slate-400 uppercase ${column.headerClassName ?? ""}`}
                      >
                        {canSort ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(column)}
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                          >
                            {column.header}
                            {isSorted ? (
                              sortDir === "asc" ? (
                                <ArrowUp size={13} className="text-blue-400" />
                              ) : (
                                <ArrowDown
                                  size={13}
                                  className="text-blue-400"
                                />
                              )
                            ) : (
                              <ArrowUpDown
                                size={13}
                                className="text-slate-500"
                              />
                            )}
                          </button>
                        ) : (
                          column.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {pageRows.map((row, index) => {
                  const rowId = getRowId(row, startIndex + index);
                  const expanded =
                    expandedRowId === rowId && Boolean(renderExpandedRow);
                  return (
                    <Fragment key={rowId}>
                      <tr className="transition-colors hover:bg-white/[0.025]">
                        {columns.map((column) => (
                          <td
                            key={column.id}
                            className={`px-4 py-4 align-middle ${column.className ?? ""}`}
                          >
                            {column.render
                              ? column.render(row)
                              : String(column.value?.(row) ?? "—")}
                          </td>
                        ))}
                      </tr>
                      {expanded && renderExpandedRow && (
                        <tr className="bg-[#080e1d]/75">
                          <td
                            colSpan={columns.length}
                            className="px-4 py-4 sm:px-6"
                          >
                            {renderExpandedRow(row)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/[0.06] bg-[#080e1d]/60 px-4 py-3 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p>
              Showing{" "}
              <span className="font-medium text-slate-200">
                {sortedRows.length === 0 ? 0 : startIndex + 1}–{endIndex}
              </span>{" "}
              of{" "}
              <span className="font-medium text-slate-200">
                {sortedRows.length}
              </span>
              {sortedRows.length !== rows.length
                ? ` (${rows.length} total)`
                : ""}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span className="text-slate-400">Rows per page</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-white/[0.08] bg-[#070d1b] px-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-500/50"
                >
                  {pageSizeOptions.map((size) => (
                    <option key={size} value={size} className="bg-[#0b1222]">
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070d1b] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/15 hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft size={14} />
                  <span>Previous</span>
                </button>
                <span className="min-w-[82px] text-center font-medium text-slate-300">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  aria-label="Next page"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070d1b] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/15 hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
