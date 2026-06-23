"use client";

/**
 * app/auth/signup/page.tsx — Account type chooser
 *
 * First step of registration. User picks Company or Professional,
 * then is routed to the appropriate registration form.
 */

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, UserCheck, ArrowRight } from "lucide-react";
import "@/components/auth/auth-shell.css";

export default function SignupPage() {
  const router = useRouter();

  return (
    <div className="animate-fade-in">
      <h1 className="auth-heading">Create account</h1>
      <p className="auth-subheading">Choose the account type that describes you best.</p>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => router.push("/auth/signup/company")}
          className="w-full flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 transition-all text-left group bg-slate-50/50"
        >
          <div className="w-11 h-11 rounded-xl bg-teal-100 flex items-center justify-center shrink-0">
            <Building2 size={20} className="text-teal-700" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900 text-sm">Company Account</p>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Create projects, manage teams, and invite professionals
            </p>
          </div>
          <ArrowRight size={16} className="text-slate-400 group-hover:text-teal-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => router.push("/auth/signup/professional")}
          className="w-full flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 transition-all text-left group bg-slate-50/50"
        >
          <div className="w-11 h-11 rounded-xl bg-teal-100 flex items-center justify-center shrink-0">
            <UserCheck size={20} className="text-teal-700" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900 text-sm">Professional Account</p>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Join projects as an architect, engineer, or site specialist
            </p>
          </div>
          <ArrowRight size={16} className="text-slate-400 group-hover:text-teal-600 shrink-0" />
        </button>
      </div>

      <p className="auth-footer-link md:hidden">
        Already have an account?{" "}
        <Link href="/auth/login">Sign in</Link>
      </p>
    </div>
  );
}
