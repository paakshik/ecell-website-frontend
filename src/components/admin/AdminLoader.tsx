import Image from "next/image";

interface AdminLoaderProps {
  /** "screen" fills the viewport, "panel" sits inside a page section. */
  variant?: "screen" | "panel";
  label?: string;
  className?: string;
  /** Set to false when the loader already sits inside a bordered card. */
  bordered?: boolean;
}

/**
 * Admin loading state. Uses the same light surface, brand mark and
 * spacing as the admin pages so loading never flashes a different look.
 */
export default function AdminLoader({
  variant = "panel",
  label = "Loading...",
  className = "",
  bordered = true,
}: AdminLoaderProps) {
  if (variant === "screen") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-screen items-center justify-center bg-[#f7f8fb] px-4"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-2.5">
            <Image
              src="/ecelllogo.png"
              alt="E-Cell NIT Silchar logo"
              width={32}
              height={32}
              className="h-8 w-8 object-contain brightness-0"
              priority
            />
            <span className="font-sans text-sm font-semibold tracking-tight text-slate-900">
              E-Cell NITS{" "}
              <span className="font-normal text-blue-600">Admin</span>
            </span>
          </div>
          <span
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"
          />
          <span className="text-xs text-slate-500">{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 bg-white py-16 ${
        bordered ? "rounded-xl border border-slate-200" : ""
      } ${className}`}
    >
      <Image
        src="/ecelllogo.png"
        alt="E-Cell NIT Silchar logo"
        width={32}
        height={32}
        className="h-8 w-8 object-contain brightness-0"
      />
      <span
        aria-hidden="true"
        className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"
      />
      <span className="font-sans text-sm text-slate-500">{label}</span>
    </div>
  );
}
