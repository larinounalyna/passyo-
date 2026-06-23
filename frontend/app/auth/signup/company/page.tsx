"use client";

/**
 * app/auth/signup/company/page.tsx — Company registration form
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Building2, Hash } from "lucide-react";
import Input from "@/components/ui/input/input";
import Button from "@/components/ui/button/button";
import { registerCompany } from "@/lib/api/auth";

const INDUSTRY_OPTIONS = [
  "Construction",
  "Real Estate",
  "Infrastructure",
  "Engineering Services",
  "Architecture",
  "Mining",
  "Energy",
  "Other",
];

const SIZE_OPTIONS = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "500+",
];

export default function CompanyRegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (field: string) =>
    setFieldErrors((prev) => ({ ...prev, [field]: "" }));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const form = e.currentTarget;
    const get = (name: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement)?.value?.trim();

    const email = get("email");
    const password = get("password");
    const confirmPassword = get("confirmPassword");
    const company_name = get("company_name");
    const company_email = get("company_email");
    const registration_number = get("registration_number");
    const industry = get("industry");
    const size = get("size");

    const errs: Record<string, string> = {};
    if (!email) errs.email = "Required";
    if (!password || password.length < 8) errs.password = "Min 8 characters";
    if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    if (!company_name) errs.company_name = "Required";
    if (!company_email) errs.company_email = "Required";

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const result = await registerCompany({
        email,
        password,
        company_name,
        company_email,
        registration_number: registration_number || undefined,
        industry: industry || undefined,
        size: size || undefined,
      });

      // Store user_id for verification step
      sessionStorage.setItem("signup_user_id", result.user_id.toString());
      sessionStorage.setItem("signup_email", email);
      router.push("/auth/signup/verify");
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center mb-4">
          <Building2 size={22} className="text-indigo-600" />
        </div>
        <h2 className="text-3xl font-bold text-neutral-900 mb-1">Company Registration</h2>
        <p className="text-neutral-500 text-sm">Create your company account on Passyo.</p>
      </div>

      {error && (
        <div className="text-red-700 text-sm bg-red-50 border border-red-200 px-3 py-2.5 rounded-lg mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Account credentials</p>

        <Input
          name="email"
          label="Your email address"
          type="email"
          placeholder="admin@company.com"
          error={fieldErrors.email}
          leftIcon={<Mail size={16} />}
          onChange={() => clearFieldError("email")}
        />
        <Input
          name="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          placeholder="Min. 8 characters"
          error={fieldErrors.password}
          leftIcon={<Lock size={16} />}
          rightIcon={
            <button type="button" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
          helperText="Must include uppercase, lowercase, number & special character"
          onChange={() => clearFieldError("password")}
        />
        <Input
          name="confirmPassword"
          label="Confirm password"
          type="password"
          placeholder="Repeat your password"
          error={fieldErrors.confirmPassword}
          leftIcon={<Lock size={16} />}
          onChange={() => clearFieldError("confirmPassword")}
        />

        <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider pt-2">Company information</p>

        <Input
          name="company_name"
          label="Company name"
          type="text"
          placeholder="Acme Construction SPA"
          error={fieldErrors.company_name}
          leftIcon={<Building2 size={16} />}
          onChange={() => clearFieldError("company_name")}
        />
        <Input
          name="company_email"
          label="Company email"
          type="email"
          placeholder="info@company.com"
          error={fieldErrors.company_email}
          leftIcon={<Mail size={16} />}
          onChange={() => clearFieldError("company_email")}
        />
        <Input
          name="registration_number"
          label="Registration number (optional)"
          type="text"
          placeholder="e.g. RC 16B12345"
          leftIcon={<Hash size={16} />}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-neutral-700 block mb-1">Industry</label>
            <select
              name="industry"
              className="w-full border border-neutral-200 rounded-lg px-3 py-2.5 text-sm text-neutral-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select…</option>
              {INDUSTRY_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-neutral-700 block mb-1">Company size</label>
            <select
              name="size"
              className="w-full border border-neutral-200 rounded-lg px-3 py-2.5 text-sm text-neutral-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select…</option>
              {SIZE_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>

        <Button
          type="submit"
          loading={loading}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-md hover:shadow-lg mt-2"
        >
          Create Company Account <ArrowRight size={16} />
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-neutral-500">
        Already registered?{" "}
        <button
          type="button"
          onClick={() => router.push("/auth/login")}
          className="text-indigo-600 font-semibold hover:text-indigo-700"
        >
          Sign in
        </button>
      </p>
    </div>
  );
}
