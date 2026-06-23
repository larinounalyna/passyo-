"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, ArrowRight, CheckCircle } from "lucide-react";
import Input from "@/components/ui/input/input";
import Button from "@/components/ui/button/button";
import { forgotPassword } from "@/lib/api/auth";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    const email = ((e.currentTarget.elements.namedItem("email") as HTMLInputElement)?.value || "").trim();
    if (!email) { setError("Please enter your email address."); return; }
    setLoading(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="animate-fade-in text-center py-8">
        <div className="w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
          <CheckCircle size={28} className="text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold text-neutral-900 mb-2">Check your email</h2>
        <p className="text-neutral-500 text-sm mb-6">
          If the email is registered, you&apos;ll receive a password reset link shortly.
        </p>
        <button type="button" onClick={() => router.push("/auth/login")} className="text-indigo-600 font-semibold text-sm">
          ← Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-neutral-900 mb-2">Reset your password</h2>
        <p className="text-neutral-500 text-sm">Enter your email and we&apos;ll send a reset link.</p>
      </div>
      {error && <div className="text-red-700 text-sm bg-red-50 border border-red-200 px-3 py-2.5 rounded-lg mb-4">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input name="email" label="Email address" type="email" placeholder="you@example.com" leftIcon={<Mail size={16} />} onChange={() => setError("")} />
        <Button type="submit" loading={loading} className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg">
          Send Reset Link <ArrowRight size={16} />
        </Button>
      </form>
      <p className="mt-4 text-center text-sm">
        <button type="button" onClick={() => router.push("/auth/login")} className="text-indigo-600 font-semibold">← Back to sign in</button>
      </p>
    </div>
  );
}
