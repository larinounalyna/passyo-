"use client";

/**
 * app/auth/signup/professional/page.tsx — Professional registration form
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowRight, UserCheck, Briefcase } from "lucide-react";
import Input from "@/components/ui/input/input";
import Button from "@/components/ui/button/button";
import { registerProfessional } from "@/lib/api/auth";

const PROFESSION_OPTIONS = [
  "Architect",
  "Civil Engineer",
  "Structural Engineer",
  "Electrical Engineer",
  "Mechanical Engineer",
  "Quantity Surveyor",
  "Project Manager",
  "Site Manager",
  "Safety Officer",
  "BIM Specialist",
  "Construction Supervisor",
  "Other",
];

export default function ProfessionalRegisterPage() {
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
    const first_name = get("first_name");
    const last_name = get("last_name");
    const profession = get("profession");
    const phone = get("phone") || undefined;
    const experience_years = parseInt(get("experience_years") || "0", 10);
    const specialization = get("specialization");

    const errs: Record<string, string> = {};
    if (!email) errs.email = "Required";
    if (!password || password.length < 8) errs.password = "Min 8 characters";
    if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    if (!first_name) errs.first_name = "Required";
    if (!last_name) errs.last_name = "Required";
    if (!profession) errs.profession = "Please select a profession";

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const result = await registerProfessional({
        email,
        password,
        first_name,
        last_name,
        profession,
        phone,
        experience_years: experience_years || undefined,
        specialization: specialization || undefined,
      });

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
          <UserCheck size={22} className="text-indigo-600" />
        </div>
        <h2 className="text-3xl font-bold text-neutral-900 mb-1">Professional Registration</h2>
        <p className="text-neutral-500 text-sm">Join Passyo as a construction professional.</p>
      </div>

      {error && (
        <div className="text-red-700 text-sm bg-red-50 border border-red-200 px-3 py-2.5 rounded-lg mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Personal information</p>

        <div className="grid grid-cols-2 gap-3">
          <Input
            name="first_name"
            label="First name"
            type="text"
            placeholder="Ahmed"
            error={fieldErrors.first_name}
            onChange={() => clearFieldError("first_name")}
          />
          <Input
            name="last_name"
            label="Last name"
            type="text"
            placeholder="Benali"
            error={fieldErrors.last_name}
            onChange={() => clearFieldError("last_name")}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-neutral-700 block mb-1">
            Profession <span className="text-red-500">*</span>
          </label>
          <select
            name="profession"
            className={`w-full border rounded-lg px-3 py-2.5 text-sm text-neutral-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              fieldErrors.profession ? "border-red-400" : "border-neutral-200"
            }`}
            onChange={() => clearFieldError("profession")}
          >
            <option value="">Select your profession…</option>
            {PROFESSION_OPTIONS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {fieldErrors.profession && (
            <p className="text-red-500 text-xs mt-1">{fieldErrors.profession}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            name="phone"
            label="Phone (optional)"
            type="tel"
            placeholder="+213 555 123 456"
          />
          <Input
            name="experience_years"
            label="Years of experience"
            type="number"
            placeholder="e.g. 5"
            leftIcon={<Briefcase size={16} />}
          />
          <Input
            name="specialization"
            label="Specialization (optional)"
            type="text"
            placeholder="e.g. Structural BIM"
          />
        </div>

        <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider pt-2">Account credentials</p>

        <Input
          name="email"
          label="Email address"
          type="email"
          placeholder="you@example.com"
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

        <Button
          type="submit"
          loading={loading}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-md hover:shadow-lg mt-2"
        >
          Create Professional Account <ArrowRight size={16} />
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
