"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CheckCircle,
  XCircle,
  Trash2,
  Eye,
  EyeOff,
  Clock,
  Pencil,
  Plus,
  X,
  Upload,
  ExternalLink,
  Search,
  Download,
  Loader2,
  AlertCircle,
  FileText,
} from "lucide-react";
import adminApi from "@/lib/adminApi";
import { blogHref } from "@/lib/utils";
import { csvCell, downloadCsvText } from "@/lib/download";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

/* ================= TYPES ================= */
type BlogStatus = "draft" | "pending" | "published";
type FilterType = "all" | "pending" | "accepted";

interface ApiBlog {
  id: string;
  title: string | null;
  tag: string | null;
  intro: string | null;
  content: string | null;
  writerName: string | null;
  writerEmail: string | null;
  writerPic: string | null;
  topicPic: string | null;
  isAccepted: boolean;
  status: string | null;
  timeStamp: string | null;
  likes: string[];
}

interface BlogForm {
  id: string;
  title: string;
  tag: string;
  intro: string;
  content: string;
  writerName: string;
  writerEmail: string;
  topicPic: string;
  status: BlogStatus;
}

type ApiErrorBody = { error?: string; message?: string };

function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

function statusOf(blog: ApiBlog): BlogStatus {
  if (blog.status === "draft" || blog.status === "pending") {
    return blog.status;
  }
  if (blog.status === "published" || blog.isAccepted) return "published";
  return "pending";
}

function statusLabel(blog: ApiBlog) {
  const status = statusOf(blog);
  if (status === "published") return "ACCEPTED";
  if (status === "draft") return "DRAFT";
  return "PENDING";
}

function formatDate(dateStr: string | null): string {
  if (!dateStr || Number.isNaN(Date.parse(dateStr))) return "—";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function fromApi(blog: ApiBlog): BlogForm {
  return {
    id: blog.id,
    title: blog.title ?? "",
    tag: blog.tag ?? "",
    intro: blog.intro ?? "",
    content: blog.content ?? "",
    writerName: blog.writerName ?? "",
    writerEmail: blog.writerEmail ?? "",
    topicPic: blog.topicPic ?? "",
    status: statusOf(blog),
  };
}

const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "dysisk9kx";
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "webinarupload";

const modalInputClass =
  "w-full rounded-xl border border-white/[0.08] bg-[#070d1b] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 transition-colors focus:border-blue-500/60";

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

  const filteredBlogs = useMemo(() => {
    const q = search.trim().toLowerCase();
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
  }, [blogs, filter, search]);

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
    <div className="flex min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_70%_45%_at_50%_100%,rgba(30,64,175,0.12),transparent)] text-white">
      <main className="admin-main min-w-0 flex-1 px-4 pt-20 pb-12 sm:px-6 lg:px-8 lg:pt-8 xl:px-10">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-400/90 uppercase">
                ADMIN / BLOGS
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Blog Management
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {blogs.length} total · {pendingCount} pending review ·{" "}
                {acceptedCount} accepted &amp; published
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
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
                  className="w-full rounded-xl border border-white/[0.08] bg-[#070d1b] py-2 pr-3.5 pl-9 text-sm text-white transition-colors outline-none placeholder:text-slate-500 focus:border-blue-500/60"
                />
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredBlogs.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b1222] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download size={14} />
                Export CSV
              </button>

              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-600/20 transition-colors hover:bg-blue-500"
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
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-all ${
                filter === "all"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                  : "border border-white/[0.08] bg-[#0b1222]/95 text-slate-300 hover:border-white/20 hover:text-white"
              }`}
            >
              ALL ({blogs.length})
            </button>

            <button
              type="button"
              onClick={() => setFilter("pending")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-all ${
                filter === "pending"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                  : "border border-white/[0.08] bg-[#0b1222]/95 text-slate-300 hover:border-white/20 hover:text-white"
              }`}
            >
              <span>PENDING</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  filter === "pending"
                    ? "bg-white/20 text-white"
                    : "bg-amber-500/20 text-amber-300"
                }`}
              >
                {pendingCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFilter("accepted")}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide uppercase transition-all ${
                filter === "accepted"
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                  : "border border-white/[0.08] bg-[#0b1222]/95 text-slate-300 hover:border-white/20 hover:text-white"
              }`}
            >
              ACCEPTED ({acceptedCount})
            </button>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#0b1222]/95 py-20 text-slate-400">
              <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
              <p className="mt-3 text-sm">Loading blogs...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-red-400" />
              <p className="mt-3 text-sm text-red-300">{error}</p>
              <button
                type="button"
                onClick={() => void fetchBlogs()}
                className="mt-4 rounded-xl border border-red-500/30 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/25"
              >
                Try Again
              </button>
            </div>
          ) : filteredBlogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#0b1222]/95 px-6 py-16 text-center">
              <FileText className="h-9 w-9 text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-300">
                No blogs found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try adjusting your search or status filter.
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
                    className={`rounded-2xl border bg-[#0b1222]/95 p-4 transition-colors sm:p-5 ${
                      isExpanded
                        ? "border-blue-500/35"
                        : "border-white/[0.07] hover:border-white/[0.14]"
                    }`}
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      {/* Left: status + title + metadata */}
                      <div className="flex min-w-0 flex-1 items-start gap-3.5">
                        <span
                          className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase ${
                            status === "published"
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                              : status === "draft"
                                ? "border-slate-500/30 bg-slate-500/15 text-slate-300"
                                : "border-amber-500/30 bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {status === "published" ? (
                            <CheckCircle size={11} />
                          ) : (
                            <Clock size={11} />
                          )}
                          {statusLabel(b)}
                        </span>

                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-sm font-semibold text-white sm:text-base">
                            {b.title ?? "Untitled"}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                            <span>{author}</span>
                            {b.tag && (
                              <>
                                <span className="text-slate-600">·</span>
                                <span className="rounded-md border border-white/[0.08] bg-[#070d1b] px-2 py-0.5 text-[11px] text-slate-300">
                                  {b.tag}
                                </span>
                              </>
                            )}
                            <span className="text-slate-600">·</span>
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
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#070d1b] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:text-white"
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
                          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-600/15 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:bg-blue-600/25"
                        >
                          <ExternalLink size={13} />
                          {b.isAccepted ? "View Live" : "Full Draft"}
                        </Link>

                        <button
                          type="button"
                          onClick={() => openEdit(b)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#070d1b] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:text-white"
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
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25"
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
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/25"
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
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/25"
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Excerpt Preview */}
                    {isExpanded && (
                      <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#070d1b] p-4">
                        <p className="mb-1.5 text-[10px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                          EXCERPT PREVIEW
                        </p>
                        <p className="text-sm leading-relaxed text-slate-300">
                          {getPreview(b) || "No content available"}
                        </p>
                        {b.writerEmail && (
                          <p className="mt-2.5 text-xs text-slate-500">
                            Author email:{" "}
                            <span className="text-slate-400">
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
                  <span className="font-semibold text-white">
                    &quot;{confirm.title}&quot;
                  </span>
                  ? It will be visible to all users.
                </>
              ) : (
                <>
                  Are you sure you want to{" "}
                  {confirm.type === "reject" ? "reject" : "delete"}{" "}
                  <span className="font-semibold text-white">
                    &quot;{confirm.title}&quot;
                  </span>
                  ? This will permanently remove the blog.
                </>
              )}
              {confirm.author && (
                <span className="mt-2 block text-xs text-slate-400">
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

/* ================= MODAL COMPONENT ================= */
function BlogModal({
  initial,
  saving,
  onClose,
  onSave,
}: {
  initial: ApiBlog | null;
  saving: boolean;
  onClose: () => void;
  onSave: (form: BlogForm) => void;
}) {
  const [form, setForm] = useState<BlogForm>(
    initial
      ? fromApi(initial)
      : {
          id: "",
          title: "",
          tag: "",
          intro: "",
          content: "",
          writerName: "",
          writerEmail: "",
          topicPic: "",
          status: "published",
        },
  );
  const [uploading, setUploading] = useState(false);

  /* ---------- CLOUDINARY UPLOAD ---------- */
  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: "POST",
          body: formData,
        },
      );

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      const data = (await res.json()) as { secure_url: string };
      setForm((prev) => ({ ...prev, topicPic: data.secure_url }));
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-md sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1222] shadow-2xl 2xl:max-w-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <h3 className="text-base font-semibold text-white sm:text-lg">
            {initial ? "Edit Blog" : "Add New Blog"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Topic Image */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Topic Image
            </label>
            <label
              htmlFor="topicPic"
              className="flex h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.15] bg-[#070d1b] text-slate-400 transition-colors hover:border-blue-500/60 hover:text-slate-200 sm:h-44"
            >
              {uploading ? (
                <span className="inline-flex items-center gap-2 text-xs sm:text-sm">
                  <Loader2 size={16} className="animate-spin text-blue-400" />
                  Uploading...
                </span>
              ) : form.topicPic ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.topicPic}
                  alt="Topic"
                  className="h-full w-full rounded-xl object-cover"
                />
              ) : (
                <>
                  <Upload size={20} className="text-blue-400" />
                  <span className="text-xs font-medium sm:text-sm">
                    Click to upload an image
                  </span>
                  <span className="text-[11px] text-slate-500">
                    JPG, PNG, WebP • Max 5MB
                  </span>
                </>
              )}

              <input
                id="topicPic"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    void uploadImage(e.target.files[0]);
                  }
                }}
              />
            </label>
          </div>

          {/* Title */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Title
            </label>
            <input
              className={modalInputClass}
              placeholder="e.g. Building your first startup"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          {/* Tag & Status */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Tag
              </label>
              <input
                className={modalInputClass}
                placeholder="Technology, Innovation"
                value={form.tag}
                onChange={(e) => setForm({ ...form, tag: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Status
              </label>
              <select
                className={modalInputClass}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as BlogStatus })
                }
              >
                <option value="published">Published</option>
                <option value="pending">Pending</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          {/* Author */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Author Name
              </label>
              <input
                className={modalInputClass}
                placeholder="Author name"
                value={form.writerName}
                onChange={(e) =>
                  setForm({ ...form, writerName: e.target.value })
                }
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Author Email
              </label>
              <input
                className={modalInputClass}
                placeholder="author@example.com"
                value={form.writerEmail}
                onChange={(e) =>
                  setForm({ ...form, writerEmail: e.target.value })
                }
              />
            </div>
          </div>

          {/* Intro */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Introduction
            </label>
            <textarea
              rows={3}
              className={`${modalInputClass} resize-none`}
              placeholder="Short introduction shown above the article..."
              value={form.intro}
              onChange={(e) => setForm({ ...form, intro: e.target.value })}
            />
          </div>

          {/* Content */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Content
            </label>
            <textarea
              rows={8}
              className={modalInputClass}
              placeholder="Write the blog content here. HTML is allowed."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>
        </div>

        <div className="flex flex-col-reverse justify-end gap-2.5 border-t border-white/[0.08] px-5 py-4 sm:flex-row sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-white/[0.08] bg-[#070d1b] px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(form)}
            disabled={saving || uploading}
            className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Blog"}
          </button>
        </div>
      </div>
    </div>
  );
}
