"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Upload, X } from "lucide-react";
import {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_UPLOAD_PRESET,
  fromApi,
  modalInputClass,
  type ApiBlog,
  type BlogForm,
  type BlogStatus,
} from "./blogUtils";
import { emailSchema, httpUrlSchema } from "@/lib/validation";

/* ================= MODAL COMPONENT ================= */
export default function BlogModal({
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

  const emailError = !emailSchema.safeParse(form.writerEmail.trim()).success;
  const imageError = !httpUrlSchema.safeParse(form.topicPic.trim()).success;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-md sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl 2xl:max-w-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
            {initial ? "Edit Blog" : "Add New Blog"}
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
          {/* Topic Image */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Topic Image
            </label>
            <label
              htmlFor="topicPic"
              className="flex h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors hover:border-blue-500 hover:text-slate-700 sm:h-44"
            >
              {uploading ? (
                <span className="inline-flex items-center gap-2 text-xs sm:text-sm">
                  <Loader2 size={16} className="animate-spin text-blue-600" />
                  Uploading...
                </span>
              ) : form.topicPic ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.topicPic}
                  alt="Topic"
                  className="h-full w-full rounded-lg object-cover"
                />
              ) : (
                <>
                  <Upload size={20} className="text-blue-600" />
                  <span className="text-xs font-medium sm:text-sm">
                    Click to upload an image
                  </span>
                  <span className="text-[11px] text-slate-500">
                    JPG, PNG, WebP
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
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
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
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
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
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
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
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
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
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Author Email
              </label>
              <input
                type="email"
                className={modalInputClass}
                placeholder="author@example.com"
                value={form.writerEmail}
                onChange={(e) =>
                  setForm({ ...form, writerEmail: e.target.value })
                }
              />
              {emailError && (
                <p className="mt-1 text-[11px] text-red-600">
                  Enter a valid email address.
                </p>
              )}
            </div>
          </div>

          {imageError && (
            <p className="text-[11px] text-red-600">
              Upload a topic image before saving.
            </p>
          )}

          {/* Intro */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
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
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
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
            onClick={() => onSave(form)}
            disabled={saving || uploading || emailError || imageError}
            className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Blog"}
          </button>
        </div>
      </div>
    </div>
  );
}
