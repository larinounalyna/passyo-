"use client";

/**
 * app/auth/login/page.tsx — Passyo login page
 *
 * Users select account type (Company / Professional) then enter email + password.
 * On success → company routes to /dashboard, professional to /projects.
 */

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Building2,
  UserCheck,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { useLogin } from "@/hooks/useLogin";
import { AccountType } from "@/types/auth";
import "@/components/auth/auth-shell.css";

function LoginContent() {
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered");
  const passwordReset = searchParams.get("reset");

  const [showPassword, setShowPassword] = useState(false);
  const [accountType, setAccountType] = useState<AccountType>("professional");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const { loading, errors, setErrors, handleLogin } = useLogin();

  if (!mounted) return null;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    await handleLogin(email, password, accountType);
  };

  return (
    <div className="animate-fade-in">
      <h1 className="auth-heading">Sign in</h1>
      <p className="auth-subheading">Access your Passyo workspace</p>

      {registered && (
        <div className="auth-alert auth-alert--success">
          <CheckCircle size={16} className="shrink-0 mt-0.5" />
          <span>Account verified! Please sign in.</span>
        </div>
      )}
      {passwordReset && (
        <div className="auth-alert auth-alert--success">
          <CheckCircle size={16} className="shrink-0 mt-0.5" />
          <span>Password reset successfully! Please sign in.</span>
        </div>
      )}

      

      <form onSubmit={onSubmit}>
        {errors.general && (
          <div className="auth-alert auth-alert--error">
            <XCircle size={16} className="shrink-0 mt-0.5" />
            <span>{errors.general}</span>
          </div>
        )}

        <div className="auth-field">
          <label htmlFor="email">Email</label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon">
              <Mail size={16} />
            </span>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              className={`auth-input ${errors.email ? "auth-input--error" : ""}`}
              onChange={() => setErrors((prev) => ({ ...prev, email: "" }))}
            />
          </div>
          {errors.email && <p className="auth-field-error">{errors.email}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="password">Password</label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon">
              <Lock size={16} />
            </span>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Your password"
              className={`auth-input ${errors.password ? "auth-input--error" : ""}`}
              onChange={() => setErrors((prev) => ({ ...prev, password: "" }))}
            />
            <button
              type="button"
              className="auth-input-icon auth-input-icon--right"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && <p className="auth-field-error">{errors.password}</p>}
        </div>

        <Link href="/auth/forgot-password" className="auth-forgot">
          Forgot password?
        </Link>

        <button type="submit" disabled={loading} className="auth-submit">
          {loading ? (
            <span className="auth-spinner" />
          ) : (
            <>
              Sign in <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <p className="auth-footer-link md:hidden">
        Don&apos;t have an account?{" "}
        <Link href="/auth/signup">Create one</Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="auth-spinner" style={{ borderColor: "#e2e8f0", borderTopColor: "#14b8a6" }} />
          <span className="text-sm text-neutral-400">Loading...</span>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
