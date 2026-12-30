"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#020617] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center shadow-2xl">
        <Image
          src="/ecelllogo.png"
          alt="E-Cell NIT Silchar logo"
          width={48}
          height={48}
          className="mx-auto mb-5 h-12 w-12 object-contain"
        />
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="mt-3 text-sm text-gray-400">
          An unexpected error occurred while loading this page. You can try
          again, or go back to the home page.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-gray-200 transition-colors hover:bg-white/5"
          >
            Go to home
          </Link>
        </div>
      </div>
    </main>
  );
}
