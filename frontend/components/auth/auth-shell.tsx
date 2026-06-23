"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HardHat } from "lucide-react";
import "./auth-shell.css";

type PanelConfig = {
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
};

const PANELS: Record<string, PanelConfig> = {
  "/auth/login": {
    title: "Welcome back",
    description:
      "Manage construction projects, teams, and site progress from one workspace built for companies and professionals.",
    actionLabel: "Create account",
    actionHref: "/auth/signup",
  },
  "/auth/signup": {
    title: "Join Passyo",
    description:
      "Register your company or professional profile to collaborate on projects, planning, and cost estimation.",
    actionLabel: "Sign in",
    actionHref: "/auth/login",
  },
  "/auth/forgot-password": {
    title: "Need help?",
    description: "We'll send a secure reset link to your registered email address.",
    actionLabel: "Back to sign in",
    actionHref: "/auth/login",
  },
  "/auth/reset-password": {
    title: "Almost there",
    description: "Choose a strong password to protect your Passyo account.",
    actionLabel: "Sign in",
    actionHref: "/auth/login",
  },
};

function resolvePanel(pathname: string): PanelConfig {
  if (pathname.startsWith("/auth/signup")) return PANELS["/auth/signup"];
  if (pathname.startsWith("/auth/forgot-password")) return PANELS["/auth/forgot-password"];
  if (pathname.startsWith("/auth/reset-password")) return PANELS["/auth/reset-password"];
  return PANELS["/auth/login"];
}

export default function AuthShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const panel = resolvePanel(pathname);
  const isSignupFlow = pathname.startsWith("/auth/signup");

  return (
    <div className="auth-page">
      <div className={`auth-card ${isSignupFlow ? "auth-card--tall" : ""}`}>
        {/* Left — form */}
        <div className="auth-form-panel">
          <Link href="/" className="auth-brand">
            <span className="auth-brand-icon">
              <HardHat size={20} strokeWidth={2.2} />
            </span>
            <span className="auth-brand-text">Passyo</span>
          </Link>
          <div className="auth-form-body">{children}</div>
        </div>

        {/* Right — welcome panel */}
        <div className="auth-welcome-panel">
          <div className="auth-welcome-curve" aria-hidden />
          <div className="auth-welcome-content">
            <h2>{panel.title}</h2>
            <p>{panel.description}</p>
            <Link href={panel.actionHref} className="auth-panel-btn">
              {panel.actionLabel}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
