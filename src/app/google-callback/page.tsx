"use client";
/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-floating-promises */

import { Suspense, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

function CallbackLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#020617] px-4 text-white">
      <div className="flex flex-col items-center gap-4 text-center">
        <Image
          src="/ecelllogo.png"
          alt="E-Cell NIT Silchar logo"
          width={64}
          height={64}
          className="h-16 w-16 object-contain"
          priority
        />
        <div
          role="status"
          aria-label="Loading"
          className="h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-white"
        />
        <p className="font-sans text-sm text-gray-400">{label}</p>
      </div>
    </div>
  );
}

function GoogleCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();

  // ✅ prevents double execution in React strict mode
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const code = params.get("code");

    if (!code) {
      toast.error("Google login failed (no code)");
      router.replace("/login");
      return;
    }

    const sendCode = async () => {
      try {
        const res = await api.post("/auth/google", { code });

        const { accessToken, user, isNewUser } = res.data.data;

        // ✅ store auth
        login(user, accessToken);

        // ✅ smart UX message
        if (isNewUser) {
          toast.success("Account created with Google");
        } else {
          toast.success("Logged in! Welcome back");
        }

        // ✅ redirect
        router.replace("/dashboard");
      } catch (err: unknown) {
        console.error("Backend error:", err);
        const axiosErr = err as { response?: { data?: { message?: string } } };
        toast.error(
          axiosErr?.response?.data?.message ?? "Google authentication failed",
        );

        router.replace("/login");
      }
    };

    sendCode();
  }, [params, router, login]);

  return <CallbackLoader label="Signing you in with Google..." />;
}

export default function GoogleCallback() {
  return (
    <Suspense fallback={<CallbackLoader label="Loading..." />}>
      <GoogleCallbackInner />
    </Suspense>
  );
}
