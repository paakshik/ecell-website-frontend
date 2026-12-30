/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument */
"use client";

import { Suspense, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

function CallbackLoader({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#020617] px-4">
      <div className="text-center">
        <Image
          src="/ecelllogo.png"
          alt="E-Cell NIT Silchar logo"
          width={64}
          height={64}
          className="mx-auto mb-6 h-16 w-16 object-contain"
          priority
        />
        <div
          role="status"
          aria-label="Loading"
          className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-blue-500/30 border-t-blue-500"
        />
        <p className="font-sans text-lg font-semibold text-white">{label}</p>
        {hint && <p className="mt-2 text-sm text-gray-500">{hint}</p>}
      </div>
    </div>
  );
}

function GoogleCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const token = searchParams.get("token");
    const userStr = searchParams.get("user");

    if (token && userStr) {
      try {
        const user = JSON.parse(decodeURIComponent(userStr));
        login(user, token);
        toast.success("Signed in with Google!");

        // Redirect back to the page user was on before login
        const redirectTo =
          typeof window !== "undefined"
            ? (sessionStorage.getItem("postLoginRedirect") ?? "/dashboard")
            : "/dashboard";
        sessionStorage.removeItem("postLoginRedirect");
        router.replace(redirectTo);
      } catch {
        toast.error("Failed to process Google login");
        router.replace("/login");
      }
    } else {
      toast.error("Login failed. Please try again.");
      router.replace("/login");
    }
  }, [searchParams, login, router]);

  return (
    <CallbackLoader label="Signing you in with Google..." hint="Please wait" />
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<CallbackLoader label="Loading..." />}>
      <GoogleCallbackInner />
    </Suspense>
  );
}
