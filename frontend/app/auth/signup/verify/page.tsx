"use client";

/**
 * app/auth/signup/verify/page.tsx — Email verification step
 *
 * Called after company or professional registration.
 * Reads user_id from sessionStorage, posts code to POST /auth/verify-email,
 * stores tokens, and redirects to login with registered=true.
 */

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Hash, ArrowRight, Mail, RefreshCw } from "lucide-react";
import Input from "@/components/ui/input/input";
import Button from "@/components/ui/button/button";
import { verifyEmail, resendVerification } from "@/lib/api/auth";

export default function VerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<number | null>(null);

  useEffect(() => {
    const uid = sessionStorage.getItem("signup_user_id");
    const em = sessionStorage.getItem("signup_email");
    if (!uid || !em) {
      router.replace("/auth/signup");
      return;
    }
    setUserId(Number(uid));
    setEmail(em);
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!userId) return;
    if (code.length !== 6 || isNaN(Number(code))) {
      setError("Please enter a valid 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      const tokens = await verifyEmail(userId, code);
      // Persist tokens
      localStorage.setItem("access_token", tokens.access_token);
      localStorage.setItem("refresh_token", tokens.refresh_token);

      // Clean up session
      sessionStorage.removeItem("signup_user_id");
      sessionStorage.removeItem("signup_email");

      router.push("/auth/login?registered=true");
    } catch (err: any) {
      setError(err.message || "Verification failed. Please check the code and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    setResendMessage("");
    setError("");
    try {
      await resendVerification(email);
      setResendMessage("A new verification code has been sent to your email.");
    } catch {
      setError("Could not resend code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
          <Mail size={22} className="text-indigo-500" />
        </div>
        <h2 className="text-3xl font-bold text-neutral-900 mb-2">Verify your email</h2>
        <p className="text-neutral-500 text-sm">
          We sent a 6-digit code to{" "}
          <span className="font-semibold text-neutral-700">{email || "your email"}</span>.
          Enter it below to activate your account.
        </p>
      </div>

      {resendMessage && (
        <div className="text-emerald-700 text-sm bg-emerald-50 border border-emerald-200 px-3 py-2.5 rounded-lg mb-4">
          {resendMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-red-500 text-sm bg-red-50 border border-red-100 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}
        <Input
          name="code"
          label="Verification code"
          type="text"
          placeholder="• • • • • •"
          leftIcon={<Hash size={16} />}
          value={code}
          inputMode="numeric"
          maxLength={6}
          onChange={(e) => {
            const val = (e.target as HTMLInputElement).value;
            if (/^\d{0,6}$/.test(val)) setCode(val);
            setError("");
          }}
        />
        <Button
          type="submit"
          loading={loading}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
        >
          Verify & Activate <ArrowRight size={16} />
        </Button>
      </form>

      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1.5 mx-auto"
        >
          <RefreshCw size={13} className={resending ? "animate-spin" : ""} />
          {resending ? "Sending…" : "Resend code"}
        </button>
      </div>

      <p className="mt-3 text-center text-sm text-neutral-500">
        <button
          type="button"
          onClick={() => router.replace("/auth/signup")}
          className="text-indigo-600 hover:text-indigo-700 font-medium"
        >
          ← Back to signup
        </button>
      </p>
    </div>
  );
}
