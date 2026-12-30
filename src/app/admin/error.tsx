"use client";

import Link from "next/link";
import Image from "next/image";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
        <Image
          src="/ecelllogo.png"
          alt="E-Cell NIT Silchar logo"
          width={40}
          height={40}
          className="mx-auto mb-4 h-10 w-10 object-contain brightness-0"
        />
        <h1 className="text-lg font-semibold text-slate-900">
          This admin page could not load
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Something went wrong while loading the data. Try again, or return to
          the admin dashboard.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
          >
            Try again
          </button>
          <Link
            href="/admin"
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
