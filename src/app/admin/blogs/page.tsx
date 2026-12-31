"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useDeferredValue,
} from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CheckCircle,
  XCircle,
  Trash2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  ExternalLink,
  Search,
  Download,
  AlertCircle,
  FileText,
} from "lucide-react";
import adminApi from "@/lib/adminApi";
import { blogHref } from "@/lib/utils";
import { csvCell, downloadCsvText } from "@/lib/download";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import AdminLoader from "@/components/admin/AdminLoader";

import {
  errorText,
  statusOf,
  statusLabel,
  formatDate,
  type ApiBlog,
  type BlogForm,
  type FilterType,
} from "./blogUtils";
import BlogModal from "./BlogModal";
/* ================= PAGE ================= */
export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<ApiBlog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ApiBlog | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<{
    id: string;
    type: "approve" | "reject" | "delete";
    title: string;
    author?: string;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<{ data: ApiBlog[] }>("/api/admin/blogs");
      setBlogs(res.data.data ?? []);
    } catch (err) {
      setError(errorText(err, "Failed to load blogs."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBlogs();
  }, [fetchBlogs]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (blog: ApiBlog) => {
    setEditing(blog);
    setModalOpen(true);
  };

  const saveBlog = async (form: BlogForm) => {
    const title = form.title.trim();
    if (!title) {
      toast.error("Title is required");
      return;
    }

    setSaving(true);
    const payload = {
      title,
      tag: form.tag.trim(),
      intro: form.intro.trim(),
      content: form.content.trim(),
      writerName: form.writerName.trim(),
      writerEmail: form.writerEmail.trim(),
      topicPic: form.topicPic.trim(),
      status: form.status,
    };

    try {
      if (editing) {
        const res = await adminApi.put<{ data: ApiBlog }>(
          `/api/admin/blogs/${editing.id}`,
          payload,
        );
        const saved = res.data.data;
        setBlogs((prev) => prev.map((b) => (b.id === editing.id ? saved : b)));
        toast.success("Blog updated");
      } else {
        const res = await adminApi.post<{ data: ApiBlog }>(
          "/api/admin/blogs",
          payload,
        );
        const saved = res.data.data;
        setBlogs((prev) => [saved, ...prev]);
        toast.success("Blog added");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(errorText(err, "Failed to save blog"));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    setConfirmLoading(true);
    try {
      if (confirm.type === "approve") {
        const res = await adminApi.patch<{ data: ApiBlog }>(
          `/api/admin/blogs/${confirm.id}/publish`,
        );
        const saved = res.data.data;
        setBlogs((prev) => prev.map((b) => (b.id === confirm.id ? saved : b)));
        toast.success("Blog approved");
      } else {
        await adminApi.delete(`/api/admin/blogs/${confirm.id}`);
        setBlogs((prev) => prev.filter((b) => b.id !== confirm.id));
        toast.success(
          confirm.type === "reject"
            ? "Blog rejected and deleted"
            : "Blog deleted",
        );
      }
      setConfirm(null);
    } catch (err) {
      toast.error(
        errorText(
          err,
          confirm.type === "approve"
            ? "Failed to approve blog"
            : "Failed to delete blog",
        ),
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const pendingCount = useMemo(
    () => blogs.filter((b) => !b.isAccepted).length,
    [blogs],
  );
  const acceptedCount = useMemo(
    () => blogs.filter((b) => b.isAccepted).length,
    [blogs],
  );

  const deferredSearch = useDeferredValue(search);

  const filteredBlogs = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return blogs.filter((b) => {
      if (filter === "pending" && b.isAccepted) return false;
      if (filter === "accepted" && !b.isAccepted) return false;
      if (!q) return true;
      const haystack = [
        b.title ?? "",
        b.writerName ?? "",
        b.writerEmail ?? "",
        b.tag ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [blogs, filter, deferredSearch]);

  const getPreview = (blog: ApiBlog) => {
    const text = blog.intro ?? blog.content ?? "";
    const clean = text.replace(/<[^>]*>/g, "");
    return clean.length > 200 ? clean.substring(0, 200) + "..." : clean;
  };

  const handleExportCsv = () => {
    if (filteredBlogs.length === 0) return;
    const header = [
      "Status",
      "Title",
      "Author",
      "Author Email",
      "Tag",
      "Date",
      "Excerpt",
    ];
    const lines = filteredBlogs.map((b) => [
      statusLabel(b),
      b.title ?? "Untitled",
      b.writerName ?? "Anonymous",
      b.writerEmail ?? "",
      b.tag ?? "",
      formatDate(b.timeStamp),
      getPreview(b),
    ]);
    downloadCsvText("blogs.csv", header, lines, csvCell);
  };

  const dialogTitle =
    confirm?.type === "approve"
      ? "Approve Blog"
      : confirm?.type === "reject"
        ? "Reject Blog"
        : "Delete Blog";

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main min-w-0 flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                Admin / Blogs
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Blog Management
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                {blogs.length} total · {pendingCount} pending review ·{" "}
                {acceptedCount} accepted &amp; published
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {blogs.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search title, author, or tag..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-sm text-slate-900 transition-colors outline-none placeholder:text-slate-500 focus:border-blue-500"
                  />
                </div>
              )}

              {blogs.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredBlogs.length === 0}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Download size={14} />
                  Export CSV
                </button>
              )}

              <button
                type="button"
                onClick={openAdd}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-[13px] font-medium text-white transition-colors hover:bg-blue-500"
              >
                <Plus size={15} />
                Add Blog
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === "all"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              All ({blogs.length})
            </button>

            <button
              type="button"
              onClick={() => setFilter("pending")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === "pending"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span>Pending</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                  filter === "pending"
                    ? "bg-white/20 text-slate-900"
                    : "text-amber-600"
                }`}
              >
                {pendingCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilter("accepted")}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === "accepted"
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Accepted ({acceptedCount})
            </button>
          </div>

          {/* Content */}
          {loading ? (
            <AdminLoader label="Loading blogs..." />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
              <p className="mt-3 text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => void fetchBlogs()}
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
              >
                Try Again
              </button>
            </div>
          ) : filteredBlogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
              <FileText className="h-9 w-9 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                {blogs.length === 0 ? "No blogs yet" : "No blogs found"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {blogs.length === 0
                  ? "Add your first blog to get started."
                  : "Try adjusting your search or status filter."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredBlogs.map((b) => {
                const status = statusOf(b);
                const isExpanded = expandedId === b.id;
                const author = b.writerName ?? b.writerEmail ?? "Anonymous";

                return (
                  <div
                    key={b.id}
                    className={`rounded-2xl border bg-white p-4 transition-colors sm:p-5 ${
                      isExpanded
                        ? status === "pending"
                          ? "border-amber-300"
                          : "border-blue-300"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      {/* Left: status + title + metadata */}
                      <div className="flex min-w-0 flex-1 items-start gap-3.5">
                        <span
                          className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                            status === "published"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : status === "draft"
                                ? "border-slate-200 bg-slate-100 text-slate-700"
                                : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {statusLabel(b)}
                        </span>

                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                            {b.title ?? "Untitled"}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                            <span>{author}</span>
                            {b.tag && (
                              <>
                                <span className="text-slate-500">·</span>
                                <span className="rounded-md border border-blue-100 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-600">
                                  {b.tag}
                                </span>
                              </>
                            )}
                            <span className="text-slate-500">·</span>
                            <span>{formatDate(b.timeStamp)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: action buttons */}
                      <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId((prev) =>
                              prev === b.id ? null : b.id,
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          {isExpanded ? (
                            <>
                              <EyeOff size={13} />
                              Hide Preview
                            </>
                          ) : (
                            <>
                              <Eye size={13} />
                              Preview
                            </>
                          )}
                        </button>

                        <Link
                          href={blogHref(b)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-100"
                        >
                          <ExternalLink size={13} />
                          {b.isAccepted ? "View Live" : "Full Draft"}
                        </Link>

                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>

                        {!b.isAccepted && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirm({
                                id: b.id,
                                type: "approve",
                                title: b.title ?? "Untitled",
                                author:
                                  b.writerName ?? b.writerEmail ?? undefined,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                          >
                            <CheckCircle size={13} />
                            Approve
                          </button>
                        )}

                        {!b.isAccepted && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirm({
                                id: b.id,
                                type: "reject",
                                title: b.title ?? "Untitled",
                                author:
                                  b.writerName ?? b.writerEmail ?? undefined,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                          >
                            <XCircle size={13} />
                            Reject
                          </button>
                        )}

                        {b.isAccepted && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirm({
                                id: b.id,
                                type: "delete",
                                title: b.title ?? "Untitled",
                                author:
                                  b.writerName ?? b.writerEmail ?? undefined,
                              })
                            }
                            title="Delete blog"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-100"
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Excerpt Preview */}
                    {isExpanded && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="mb-1.5 text-xs font-medium text-slate-500">
                          Excerpt Preview
                        </p>
                        <p className="text-sm leading-relaxed text-slate-700">
                          {getPreview(b) || "No content available"}
                        </p>
                        {b.writerEmail && (
                          <p className="mt-2.5 text-xs text-slate-500">
                            Author email:{" "}
                            <span className="text-slate-500">
                              {b.writerEmail}
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* ================= ADD / EDIT MODAL ================= */}
      {modalOpen && (
        <BlogModal
          initial={editing}
          saving={saving}
          onClose={() => {
            if (!saving) setModalOpen(false);
          }}
          onSave={(form) => void saveBlog(form)}
        />
      )}

      {/* ================= CONFIRM MODAL ================= */}
      <ConfirmDialog
        open={confirm !== null}
        title={dialogTitle}
        message={
          confirm ? (
            <>
              {confirm.type === "approve" ? (
                <>
                  Are you sure you want to approve{" "}
                  <span className="font-semibold text-slate-900">
                    &quot;{confirm.title}&quot;
                  </span>
                  ? It will be visible to all users.
                </>
              ) : (
                <>
                  Are you sure you want to{" "}
                  {confirm.type === "reject" ? "reject" : "delete"}{" "}
                  <span className="font-semibold text-slate-900">
                    &quot;{confirm.title}&quot;
                  </span>
                  ? This will permanently remove the blog.
                </>
              )}
              {confirm.author && (
                <span className="mt-2 block text-xs text-slate-500">
                  by {confirm.author}
                </span>
              )}
            </>
          ) : (
            ""
          )
        }
        confirmLabel={
          confirm?.type === "approve"
            ? "Yes, Approve"
            : confirm?.type === "reject"
              ? "Yes, Reject"
              : "Yes, Delete"
        }
        variant={confirm?.type === "approve" ? "success" : "danger"}
        loading={confirmLoading}
        onConfirm={() => void handleConfirm()}
        onCancel={() => {
          if (!confirmLoading) setConfirm(null);
        }}
      />
    </div>
  );
}
