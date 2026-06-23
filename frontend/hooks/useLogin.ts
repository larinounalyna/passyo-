"use client";

/**
 * hooks/useLogin.ts — Passyo login hook
 *
 * Replaces the old HR-system hook. Handles account_type selection
 * and routes company → /dashboard, professional → /projects.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { AccountType } from "@/types/auth";

type LoginErrors = Record<string, string>;

export function useLogin() {
  const router = useRouter();
  const { login } = useAuth();

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});

  const handleLogin = async (
    email: string,
    password: string,
    accountType: AccountType,
    t?: any // optional i18n translations object
  ) => {
    const newErrors: LoginErrors = {};

    if (!email) newErrors.email = "Email is required";
    if (!password) newErrors.password = "Password is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);
      setErrors({});

      const profile = await login(email, password, accountType);

      // Route based on account type
      if (profile.account_type === "company") {
        router.push("/dashboard");
      } else {
        router.push("/projects");
      }
    } catch (error: any) {
      const message: string =
        error?.message || "Login failed. Please try again.";
      const lower = message.toLowerCase();

      if (lower.includes("email") || lower.includes("not found")) {
        setErrors({ email: message });
      } else if (lower.includes("password")) {
        setErrors({ password: message });
      } else if (lower.includes("verified")) {
        // Return unverified user_id if present in error info
        setErrors({ general: message });
      } else {
        setErrors({ general: message });
      }
    } finally {
      setLoading(false);
    }
  };

  return { loading, errors, setErrors, handleLogin };
}
