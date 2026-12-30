/* ================= TYPES ================= */
export type BlogStatus = "draft" | "pending" | "published";
export type FilterType = "all" | "pending" | "accepted";

export interface ApiBlog {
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

export interface BlogForm {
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

export type ApiErrorBody = { error?: string; message?: string };

export function errorText(err: unknown, fallback: string) {
  const body = (err as { response?: { data?: ApiErrorBody } }).response?.data;
  return body?.error ?? body?.message ?? fallback;
}

export function statusOf(blog: ApiBlog): BlogStatus {
  if (blog.status === "draft" || blog.status === "pending") {
    return blog.status;
  }
  if (blog.status === "published" || blog.isAccepted) return "published";
  return "pending";
}

export function statusLabel(blog: ApiBlog) {
  const status = statusOf(blog);
  if (status === "published") return "Accepted";
  if (status === "draft") return "Draft";
  return "Pending";
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr || Number.isNaN(Date.parse(dateStr))) return "—";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fromApi(blog: ApiBlog): BlogForm {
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

export const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "dysisk9kx";
export const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? "webinarupload";

export const modalInputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-500 transition-colors hover:border-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
