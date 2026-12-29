"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import {
  Trash2,
  X,
  Reply,
  RefreshCw,
  Mail,
  Search,
  Download,
  Loader2,
  AlertCircle,
} from "lucide-react";

import adminApi from "@/lib/adminApi";
import { csvCell, downloadCsvText } from "@/lib/download";
import ConfirmDialog from "@/components/admin/ConfirmDialog";

/* ================= TYPES ================= */

interface Query {
  id: string;
  name: string;
  email: string;
  message: string;
  read: boolean;
  createdAt: string;
}

type MessageFilter = "ALL" | "UNREAD" | "READ";

/* ================= HELPERS ================= */

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function initialFor(name: string, email: string): string {
  const src = name.trim() || email.trim() || "?";
  return src[0]!.toUpperCase();
}

/* ================= PAGE ================= */

export default function AdminMessagesPage() {
  const [queries, setQueries] = useState<Query[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<MessageFilter>("ALL");
  const [search, setSearch] = useState("");
  const [activeMessage, setActiveMessage] = useState<Query | null>(null);
  const [compose, setCompose] = useState({
    open: false,
    to: "",
    subject: "",
    body: "",
  });
  const [deleteTarget, setDeleteTarget] = useState<Query | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchQueries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.get<Query[]>("/api/query");
      setQueries(res.data);
    } catch {
      setError("Failed to fetch messages. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchQueries();
  }, [fetchQueries]);

  const unreadCount = useMemo(
    () => queries.filter((q) => !q.read).length,
    [queries],
  );
  const readCount = useMemo(
    () => queries.filter((q) => q.read).length,
    [queries],
  );

  const searchedQueries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queries.filter((item) => {
      if (filter === "UNREAD" && item.read) return false;
      if (filter === "READ" && !item.read) return false;
      if (!q) return true;
      return `${item.name} ${item.email} ${item.message}`
        .toLowerCase()
        .includes(q);
    });
  }, [queries, filter, search]);

  const unreadList = useMemo(
    () => searchedQueries.filter((q) => !q.read),
    [searchedQueries],
  );
  const readList = useMemo(
    () => searchedQueries.filter((q) => q.read),
    [searchedQueries],
  );

  const handleMarkRead = async (id: string) => {
    try {
      await adminApi.patch(`/api/query/${id}/read`);
      setQueries((prev) =>
        prev.map((q) => (q.id === id ? { ...q, read: true } : q)),
      );
      window.dispatchEvent(new Event("queries:updated"));
      setActiveMessage((prev) =>
        prev?.id === id ? { ...prev, read: true } : prev,
      );
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const handleMarkUnread = async (id: string) => {
    try {
      await adminApi.patch(`/api/query/${id}/unread`);
      setQueries((prev) =>
        prev.map((q) => (q.id === id ? { ...q, read: false } : q)),
      );
      window.dispatchEvent(new Event("queries:updated"));
      setActiveMessage((prev) =>
        prev?.id === id ? { ...prev, read: false } : prev,
      );
    } catch {
      toast.error("Failed to mark as unread");
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await adminApi.delete(`/api/query/${id}`);
      setQueries((prev) => prev.filter((q) => q.id !== id));
      window.dispatchEvent(new Event("queries:updated"));
      setActiveMessage((prev) => (prev?.id === id ? null : prev));
      toast.success("Message deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete message");
    } finally {
      setDeleting(false);
    }
  };

  const openReply = (q: Query) => {
    setCompose({
      open: true,
      to: q.email,
      subject: `Re: Query from ${q.name}`,
      body: "",
    });
  };

  const handleExportCsv = () => {
    if (searchedQueries.length === 0) return;
    const header = ["Name", "Email", "Status", "Received", "Message"];
    const lines = searchedQueries.map((q) => [
      q.name,
      q.email,
      q.read ? "Read" : "Unread",
      new Date(q.createdAt).toLocaleString(),
      q.message,
    ]);
    downloadCsvText("messages.csv", header, lines, csvCell);
  };

  const renderMessageCard = (q: Query) => {
    const isUnread = !q.read;
    return (
      <div
        key={q.id}
        className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
          isUnread
            ? "border-blue-500/25 bg-[#0b1222]/95 hover:border-blue-500/40"
            : "border-white/[0.07] bg-[#0b1222]/95 hover:border-white/[0.14]"
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isUnread
                    ? "border border-blue-500/30 bg-blue-600/20 text-blue-300"
                    : "border border-white/[0.08] bg-[#070d1b] text-slate-300"
                }`}
              >
                {initialFor(q.name, q.email)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {q.name}
                </p>
                <p className="truncate text-xs text-slate-400">{q.email}</p>
              </div>
            </div>
            <span className="shrink-0 text-xs text-slate-500">
              {timeAgo(q.createdAt)}
            </span>
          </div>

          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-300">
            {q.message}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5">
          <button
            type="button"
            onClick={() => setActiveMessage(q)}
            className="text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
          >
            Read Full
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openReply(q)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                isUnread
                  ? "border border-blue-500/30 bg-blue-600/20 text-blue-300 hover:bg-blue-600/30"
                  : "border border-white/[0.08] bg-[#070d1b] text-slate-200 hover:border-white/20 hover:text-white"
              }`}
            >
              Reply
            </button>

            <button
              type="button"
              onClick={() =>
                void (q.read ? handleMarkUnread(q.id) : handleMarkRead(q.id))
              }
              className="text-xs text-slate-400 transition-colors hover:text-white"
            >
              {q.read ? "Mark Unread" : "Mark Read"}
            </button>

            <button
              type="button"
              onClick={() => setDeleteTarget(q)}
              title="Delete message"
              aria-label="Delete message"
              className="text-slate-500 transition-colors hover:text-red-400"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_70%_45%_at_50%_100%,rgba(30,64,175,0.12),transparent)] text-white">
      <main className="admin-main min-w-0 flex-1 px-4 pt-20 pb-12 sm:px-6 lg:px-8 lg:pt-8 xl:px-10">
        <div className="mx-auto w-full max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-blue-400/90 uppercase">
                ADMIN / MESSAGES
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Contact Queries
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Review and respond to incoming messages from the public contact
                form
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
                  placeholder="Search messages..."
                  className="w-full rounded-xl border border-white/[0.08] bg-[#070d1b] py-2 pr-3.5 pl-9 text-sm text-white transition-colors outline-none placeholder:text-slate-500 focus:border-blue-500/60"
                />
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={searchedQueries.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b1222] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Download size={14} />
                Export CSV
              </button>

              <button
                type="button"
                onClick={() => void fetchQueries()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b1222] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:text-white disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "UNREAD", "READ"] as MessageFilter[]).map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                      : "border border-white/[0.08] bg-[#0b1222]/95 text-slate-300 hover:border-white/20 hover:text-white"
                  }`}
                >
                  <span>
                    {f === "ALL"
                      ? `All (${queries.length})`
                      : f === "UNREAD"
                        ? "Unread"
                        : `Read (${readCount})`}
                  </span>
                  {f === "UNREAD" && unreadCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-blue-500/20 text-blue-300"
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Body */}
          {loading && queries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#0b1222]/95 py-20 text-slate-400">
              <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
              <p className="mt-3 text-sm">Loading messages...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/5 px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-red-400" />
              <p className="mt-3 text-sm text-red-300">{error}</p>
              <button
                type="button"
                onClick={() => void fetchQueries()}
                className="mt-4 rounded-xl border border-red-500/30 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/25"
              >
                Try Again
              </button>
            </div>
          ) : searchedQueries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#0b1222]/95 px-6 py-16 text-center">
              <Mail className="h-9 w-9 text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-300">
                {queries.length === 0
                  ? "No messages yet. Queries from the contact form will appear here."
                  : "No messages match this filter."}
              </p>
            </div>
          ) : filter === "ALL" ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Unread Column */}
              <section className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-sm font-semibold text-white">
                    Unread Messages
                  </h2>
                  <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-300">
                    {unreadList.length} New
                  </span>
                </div>

                {unreadList.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/60 p-8 text-center text-xs text-slate-500">
                    No unread messages.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {unreadList.map(renderMessageCard)}
                  </div>
                )}
              </section>

              {/* Read Column */}
              <section className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-sm font-semibold text-white">
                    Read Messages
                  </h2>
                </div>

                {readList.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.07] bg-[#0b1222]/60 p-8 text-center text-xs text-slate-500">
                    No read messages.
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {readList.map(renderMessageCard)}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {searchedQueries.map(renderMessageCard)}
            </div>
          )}
        </div>
      </main>

      {/* ================= DELETE CONFIRM DIALOG ================= */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Message?"
        message="This message will be permanently removed. This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={() => {
          if (deleteTarget) void handleDelete(deleteTarget.id);
        }}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />

      {/* ================= READ MORE POPUP ================= */}
      {activeMessage && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1222] shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveMessage(null)}
              aria-label="Close message"
              className="absolute top-4 right-4 rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3.5 border-b border-white/[0.08] p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-blue-500/30 bg-blue-600/20 text-sm font-semibold text-blue-300">
                {initialFor(activeMessage.name, activeMessage.email)}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {activeMessage.name}
                </p>
                <p className="text-xs text-slate-400">
                  {activeMessage.email} · {timeAgo(activeMessage.createdAt)}
                </p>
              </div>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-5 text-sm leading-relaxed whitespace-pre-wrap text-slate-200">
              {activeMessage.message}
            </div>

            <div className="flex flex-col items-start justify-between gap-3 border-t border-white/[0.08] bg-[#070d1b]/60 p-5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => openReply(activeMessage)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 sm:w-auto"
              >
                <Reply size={15} /> Reply
              </button>

              <button
                type="button"
                onClick={() => {
                  if (activeMessage.read) {
                    void handleMarkUnread(activeMessage.id);
                  } else {
                    void handleMarkRead(activeMessage.id);
                  }
                }}
                className="text-xs font-medium text-slate-300 transition-colors hover:text-white"
              >
                {activeMessage.read ? "Mark as Unread" : "Mark as Read"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= EMAIL POPUP ================= */}
      {compose.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
          <div className="w-full max-w-xl rounded-2xl border border-white/[0.08] bg-[#0b1222] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Reply Email
              </h3>
              <button
                type="button"
                aria-label="Close reply modal"
                onClick={() => setCompose({ ...compose, open: false })}
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <input
                className="w-full rounded-xl border border-white/[0.08] bg-[#070d1b] px-3.5 py-2.5 text-sm text-slate-300 outline-none"
                value={compose.to}
                readOnly
              />
              <input
                className="w-full rounded-xl border border-white/[0.08] bg-[#070d1b] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500/60"
                placeholder="Subject"
                value={compose.subject}
                onChange={(e) =>
                  setCompose({ ...compose, subject: e.target.value })
                }
              />
              <textarea
                className="h-32 w-full rounded-xl border border-white/[0.08] bg-[#070d1b] px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500/60"
                placeholder="Type your reply..."
                value={compose.body}
                onChange={(e) =>
                  setCompose({ ...compose, body: e.target.value })
                }
              />
            </div>

            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCompose({ ...compose, open: false })}
                className="rounded-xl border border-white/[0.08] bg-[#070d1b] px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
                onClick={() => {
                  const subject = encodeURIComponent(compose.subject);
                  const body = encodeURIComponent(compose.body);
                  window.location.href = `mailto:${compose.to}?subject=${subject}&body=${body}`;
                  setCompose({ ...compose, open: false });
                }}
              >
                Send Email
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
