"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import {
  Plus,
  Trash2,
  X,
  Upload,
  Search,
  Download,
  Loader2,
  AlertCircle,
  Calendar,
} from "lucide-react";
import adminApi from "@/lib/adminApi";
import { csvCell, downloadCsvText } from "@/lib/download";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import AdminLoader from "@/components/admin/AdminLoader";
import { firstZodError, webinarFormSchema } from "@/lib/validation";

/* ================= TYPES ================= */
type WebinarStatus = "DRAFT" | "OPEN" | "CLOSED" | "ENDED";

interface Webinar {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  tags: string[];
  description: string;
  registered: number;
  status: WebinarStatus;
  poster?: string;
}

interface ApiWebinar {
  id: string;
  title: string;
  description: string | null;
  date: string;
  time: string | null;
  venue: string | null;
  tags: string[];
  coverImage: string | null;
  registered: number;
  status: WebinarStatus;
}

type ApiErrorBody = { error?: string; message?: string };

function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

function fromApi(w: ApiWebinar): Webinar {
  return {
    id: w.id,
    title: w.title,
    date: w.date ? w.date.slice(0, 10) : "",
    time: w.time ?? "",
    venue: w.venue ?? "",
    tags: w.tags ?? [],
    description: w.description ?? "",
    registered: w.registered ?? 0,
    status: w.status,
    poster: w.coverImage ?? "",
  };
}

function parseDateBadge(dateStr: string): {
  month: string;
  day: string;
  year: string;
} {
  if (!dateStr) return { month: "TBD", day: "—", year: "" };
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = Date.parse(dateStr);
    if (Number.isNaN(fallback)) return { month: "TBD", day: "—", year: "" };
    const d = new Date(fallback);
    return {
      month: d.toLocaleString("en-US", { month: "short" }).toUpperCase(),
      day: String(d.getDate()).padStart(2, "0"),
      year: String(d.getFullYear()),
    };
  }
  return {
    month: parsed.toLocaleString("en-US", { month: "short" }).toUpperCase(),
    day: String(parsed.getDate()).padStart(2, "0"),
    year: String(parsed.getFullYear()),
  };
}

const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "dysisk9kx";
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "webinarupload";

const STATUS_LABELS: Record<WebinarStatus, string> = {
  OPEN: "Registration Open",
  CLOSED: "Registration Closed",
  DRAFT: "Draft",
  ENDED: "Ended",
};

const modalInputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-500 transition-colors hover:border-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200";

/* ================= PAGE ================= */
export default function AdminWebinarsPage() {
  const [webinars, setWebinars] = useState<Webinar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Webinar | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<{
    id: string;
    type: "close" | "delete";
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const fetchWebinars = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<{ data: ApiWebinar[] }>("/api/webinars");
      setWebinars((res.data.data ?? []).map(fromApi));
    } catch (err) {
      setError(errorText(err, "Failed to load webinars."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchWebinars();
  }, [fetchWebinars]);

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (webinar: Webinar) => {
    setEditing(webinar);
    setModalOpen(true);
  };

  const saveWebinar = async (data: Webinar) => {
    setSaving(true);
    const poster = data.poster?.trim();
    const payload = {
      title: data.title.trim(),
      description: data.description.trim(),
      date: data.date,
      time: data.time.trim(),
      venue: data.venue.trim(),
      tags: data.tags.map((t) => t.trim()).filter(Boolean),
      coverImage: poster ?? null,
      status: data.status,
    };

    try {
      if (editing) {
        const res = await adminApi.put<{ data: ApiWebinar }>(
          `/api/webinars/${editing.id}`,
          payload,
        );
        const saved = fromApi(res.data.data);
        setWebinars((prev) =>
          prev.map((w) => (w.id === editing.id ? saved : w)),
        );
        toast.success("Webinar updated");
      } else {
        const res = await adminApi.post<{ data: ApiWebinar }>(
          "/api/webinars",
          payload,
        );
        const saved = fromApi(res.data.data);
        setWebinars((prev) => [saved, ...prev]);
        toast.success("Webinar added");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(errorText(err, "Failed to save webinar"));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    setConfirmLoading(true);
    try {
      if (confirm.type === "close") {
        const res = await adminApi.patch<{ data: ApiWebinar }>(
          `/api/webinars/${confirm.id}/close`,
        );
        const saved = fromApi(res.data.data);
        setWebinars((prev) =>
          prev.map((w) => (w.id === confirm.id ? saved : w)),
        );
        toast.success("Registration closed");
      } else {
        await adminApi.delete(`/api/webinars/${confirm.id}`);
        setWebinars((prev) => prev.filter((w) => w.id !== confirm.id));
        toast.success("Webinar deleted");
      }
      setConfirm(null);
    } catch (err) {
      toast.error(
        errorText(
          err,
          confirm.type === "close"
            ? "Failed to close registration"
            : "Failed to delete webinar",
        ),
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const filteredWebinars = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return webinars;
    return webinars.filter((w) =>
      [w.title, w.venue, w.date, w.description, ...w.tags]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [webinars, search]);

  const handleExportCsv = () => {
    if (filteredWebinars.length === 0) return;
    const header = [
      "Title",
      "Date",
      "Time",
      "Venue",
      "Status",
      "Registered",
      "Tags",
    ];
    const lines = filteredWebinars.map((w) => [
      w.title,
      w.date,
      w.time,
      w.venue,
      STATUS_LABELS[w.status],
      String(w.registered),
      w.tags.join(", "),
    ]);
    downloadCsvText("webinars.csv", header, lines, csvCell);
  };

  return (
    <div className="flex min-h-screen bg-[#f7f8fb] text-slate-900">
      <main className="admin-main min-w-0 flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-10 lg:pt-8">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-600 uppercase">
                Admin / Webinars
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Webinars &amp; Speaker Sessions
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Schedule upcoming sessions, upload posters, and manage
                registrations.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {webinars.length > 0 && (
                <div className="relative w-full sm:w-64">
                  <Search
                    size={15}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search webinars..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-sm text-slate-900 transition-colors outline-none placeholder:text-slate-500 focus:border-blue-500"
                  />
                </div>
              )}

              {webinars.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredWebinars.length === 0}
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
                Add Webinar
              </button>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <AdminLoader label="Loading webinars..." />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-red-600" />
              <p className="mt-3 text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => void fetchWebinars()}
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
              >
                Try Again
              </button>
            </div>
          ) : filteredWebinars.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
              <Calendar className="h-9 w-9 text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                {webinars.length === 0
                  ? "No webinars yet. Add one to get started."
                  : "No webinars match your search."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredWebinars.map((w) => {
                const badge = parseDateBadge(w.date);
                const cleanTags = w.tags.map((t) => t.trim()).filter(Boolean);

                return (
                  <div
                    key={w.id}
                    className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-4 sm:gap-5">
                      {/* Date Badge */}
                      <div
                        className={`flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl border py-2.5 text-center sm:w-20 sm:py-3 ${
                          w.status === "OPEN"
                            ? "border-blue-200 bg-blue-50"
                            : "border-slate-200 bg-slate-50"
                        }`}
                      >
                        <span
                          className={`text-[11px] font-semibold tracking-wide uppercase ${
                            w.status === "OPEN"
                              ? "text-blue-700"
                              : "text-slate-500"
                          }`}
                        >
                          {badge.month}
                        </span>
                        <span className="mt-0.5 text-2xl leading-tight font-bold text-slate-900">
                          {badge.day}
                        </span>
                        {badge.year && (
                          <span className="text-[11px] text-slate-500">
                            {badge.year}
                          </span>
                        )}
                      </div>

                      {/* Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                            {w.title}
                          </h2>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              w.status === "OPEN"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : w.status === "CLOSED"
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-slate-200 bg-slate-100 text-slate-700"
                            }`}
                          >
                            {w.status === "OPEN" && (
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            )}
                            {STATUS_LABELS[w.status]}
                          </span>
                        </div>

                        {w.description && (
                          <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">
                            {w.description}
                          </p>
                        )}

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                          {w.time && <span>{w.time}</span>}
                          {w.time && w.venue && (
                            <span className="text-slate-500">·</span>
                          )}
                          {w.venue && <span>{w.venue}</span>}
                          {(w.time || w.venue) && (
                            <span className="text-slate-500">·</span>
                          )}
                          <span className="font-semibold text-blue-600">
                            {w.registered} Registered
                          </span>
                        </div>

                        {cleanTags.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {cleanTags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 uppercase"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(w)}
                        className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        Edit Details
                      </button>

                      {w.status === "OPEN" && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirm({ id: w.id, type: "close" })
                          }
                          className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-100"
                        >
                          Close Reg
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setConfirm({ id: w.id, type: "delete" })}
                        title="Delete webinar"
                        aria-label="Delete webinar"
                        className="rounded-lg border border-red-200 bg-red-50 p-2 text-red-600 transition-colors hover:bg-red-100"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* ================= ADD / EDIT MODAL ================= */}
      {modalOpen && (
        <WebinarModal
          initial={editing}
          saving={saving}
          onClose={() => {
            if (!saving) setModalOpen(false);
          }}
          onSave={(w) => void saveWebinar(w)}
        />
      )}

      {/* ================= CONFIRM MODAL ================= */}
      <ConfirmDialog
        open={confirm !== null}
        title="Are you sure?"
        message={
          confirm?.type === "close"
            ? "This will close registration for this webinar."
            : "This webinar will be permanently removed."
        }
        confirmLabel={
          confirm?.type === "close" ? "Close Registration" : "Delete"
        }
        variant={confirm?.type === "close" ? "warning" : "danger"}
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
function WebinarModal({
  initial,
  saving,
  onClose,
  onSave,
}: {
  initial: Webinar | null;
  saving: boolean;
  onClose: () => void;
  onSave: (w: Webinar) => void;
}) {
  const handleSaveClick = () => {
    const parsed = webinarFormSchema.safeParse({
      title: form.title,
      date: form.date,
      time: form.time,
      venue: form.venue,
      description: form.description,
      tags: form.tags,
    });
    if (!parsed.success) {
      toast.error(firstZodError(parsed.error));
      return;
    }
    onSave(form);
  };

  const [form, setForm] = useState<Webinar>({
    id: initial?.id ?? "",
    title: initial?.title ?? "",
    date: initial?.date ?? "",
    time: initial?.time ?? "",
    venue: initial?.venue ?? "",
    tags: initial?.tags ?? [],
    description: initial?.description ?? "",
    registered: initial?.registered ?? 0,
    status: initial?.status ?? "DRAFT",
    poster: initial?.poster ?? "",
  });

  const [uploading, setUploading] = useState(false);

  /* ---------- CLOUDINARY UPLOAD ---------- */
  const uploadPoster = async (file: File) => {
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

      type CloudinaryResponse = {
        secure_url: string;
      };

      const data = (await res.json()) as CloudinaryResponse;
      setForm((prev) => ({ ...prev, poster: data.secure_url }));
    } catch {
      toast.error("Failed to upload poster");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-md sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl 2xl:max-w-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
            {initial ? "Edit Webinar" : "Add New Webinar"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="admin-modal-scroll space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Poster */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Webinar Poster
            </label>
            <label
              htmlFor="poster"
              className="flex h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors hover:border-blue-500 hover:text-slate-700 sm:h-44"
            >
              {uploading ? (
                <span className="inline-flex items-center gap-2 text-xs sm:text-sm">
                  <Loader2 size={16} className="animate-spin text-blue-600" />
                  Uploading...
                </span>
              ) : form.poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.poster || "/placeholder.svg"}
                  alt="Poster"
                  className="h-full w-full rounded-lg object-cover"
                />
              ) : (
                <>
                  <Upload size={20} className="text-blue-600" />
                  <span className="text-xs font-medium sm:text-sm">
                    Click to upload or drag and drop
                  </span>
                  <span className="text-[11px] text-slate-500">
                    JPG, PNG • Recommended 800×400
                  </span>
                </>
              )}

              <input
                id="poster"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    void uploadPoster(e.target.files[0]);
                  }
                }}
              />
            </label>
          </div>

          {/* Title */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Title
            </label>
            <input
              className={modalInputClass}
              placeholder="e.g. Masterclass: Advanced UI Design"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Date
              </label>
              <input
                type="date"
                className={modalInputClass}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Time
              </label>
              <input
                className={modalInputClass}
                placeholder="10:00 AM – 11:30 AM IST"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              />
            </div>
          </div>

          {/* Venue */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Venue
            </label>
            <input
              className={modalInputClass}
              placeholder="Zoom / Google Meet / Auditorium"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
            />
          </div>

          {/* Tags */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Tags (comma separated)
            </label>
            <input
              className={modalInputClass}
              placeholder="ai, design, frontend"
              value={form.tags.join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  tags: e.target.value.split(","),
                })
              }
            />
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Description
            </label>
            <textarea
              rows={3}
              className={`${modalInputClass} resize-none`}
              placeholder="Write detailed webinar description here..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          {/* Status */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Status
            </label>
            <select
              aria-label="Webinar status"
              className={modalInputClass}
              value={form.status}
              onChange={(e) =>
                setForm({
                  ...form,
                  status: e.target.value as WebinarStatus,
                })
              }
            >
              {(Object.keys(STATUS_LABELS) as WebinarStatus[]).map((status) => (
                <option key={status} value={status} className="bg-slate-50">
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col-reverse justify-end gap-2.5 border-t border-slate-200 px-5 py-4 sm:flex-row sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveClick}
            disabled={saving || uploading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Webinar"}
          </button>
        </div>
      </div>
    </div>
  );
}
