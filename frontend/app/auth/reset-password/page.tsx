"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Eye, EyeOff, ArrowRight, CheckCircle } from "lucide-react";
import Input from "@/components/ui/input/input";
import Button from "@/components/ui/button/button";
import { resetPassword } from "@/lib/api/auth";

function ResetPasswordContent() {
  const router = useRouter();
  const params = useSearchParams();
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const token = params.get("token") || "";

  useEffect(() => { if (!token) router.replace("/auth/forgot-password"); }, [token, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    const form = e.currentTarget;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    const confirm = (form.elements.namedItem("confirm") as HTMLInputElement).value;
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    setLoading(true);
    try {
      await resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => router.push("/auth/login?reset=true"), 2000);
    } catch (err: any) {
      setError(err.message || "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-neutral-900 mb-2">Set new password</h2>
        <p className="text-neutral-500 text-sm">Choose a strong password for your account.</p>
      </div>
      {success && (
        <div className="flex items-start gap-2 text-emerald-700 text-sm bg-emerald-50 border border-emerald-200 px-3 py-2.5 rounded-lg mb-4">
          <CheckCircle size={16} className="mt-0.5 shrink-0" />
          Password updated! Redirecting…
        </div>
      )}
      {error && <div className="text-red-700 text-sm bg-red-50 border border-red-200 px-3 py-2.5 rounded-lg mb-4">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input name="password" label="New password" type={showPw ? "text" : "password"} placeholder="Min. 8 characters"
          leftIcon={<Lock size={16} />}
          rightIcon={<button type="button" onClick={() => setShowPw(!showPw)}>{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button>}
          onChange={() => setError("")} />
        <Input name="confirm" label="Confirm password" type="password" placeholder="Repeat password" leftIcon={<Lock size={16} />} onChange={() => setError("")} />
        <Button type="submit" loading={loading} disabled={success} className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg">
          Reset Password <ArrowRight size={16} />
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[300px] flex items-center justify-center"><div className="w-8 h-8 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" /></div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
