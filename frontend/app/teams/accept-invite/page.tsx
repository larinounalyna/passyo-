"use client";

import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { acceptTeamMemberInvitation } from "@/lib/api/teams";

function AcceptTeamInviteInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [teamId, setTeamId] = useState<number | null>(null);
  const [teamName, setTeamName] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setState("error");
      setErrorMsg("Invalid invitation link. No token provided.");
      return;
    }

    const accessToken = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!accessToken) {
      router.push(`/auth/login?redirect=/teams/accept-invite%3Ftoken%3D${token}`);
      return;
    }

    acceptTeamMemberInvitation(token)
      .then((res) => {
        setTeamId(res.team_id);
        setTeamName(res.team_name);
        setState("success");
        setTimeout(() => {
          router.push(`/teams/${res.team_id}`);
        }, 3000);
      })
      .catch((err: unknown) => {
        setErrorMsg(err instanceof Error ? err.message : "Failed to accept invitation.");
        setState("error");
      });
  }, [token, router]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg, #0f172a)",
        padding: 20,
      }}
    >
      <div
        style={{
          background: "var(--surface, #1e293b)",
          border: "1px solid var(--border, #334155)",
          borderRadius: 16,
          padding: 40,
          maxWidth: 440,
          width: "100%",
          textAlign: "center",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
      >
        <div style={{ fontSize: 36, marginBottom: 16 }}>
          {state === "loading" ? "⏳" : state === "success" ? "✅" : "❌"}
        </div>

        {state === "loading" && (
          <>
            <h2 style={{ color: "var(--text-1, #f8fafc)", margin: "0 0 8px", fontSize: 20 }}>
              Accepting invitation…
            </h2>
            <p style={{ color: "var(--text-3, #94a3b8)", margin: 0, fontSize: 14 }}>
              Please wait while we process your invitation.
            </p>
          </>
        )}

        {state === "success" && (
          <>
            <h2 style={{ color: "var(--text-1, #f8fafc)", margin: "0 0 8px", fontSize: 20 }}>
              Welcome to the team!
            </h2>
            <p style={{ color: "var(--text-3, #94a3b8)", margin: "0 0 24px", fontSize: 14 }}>
              You have successfully joined <strong style={{ color: "var(--text-1, #f8fafc)" }}>{teamName}</strong>.
              Redirecting you to the team page…
            </p>
            {teamId && (
              <Link
                href={`/teams/${teamId}`}
                style={{
                  display: "inline-block",
                  background: "var(--accent, #0f766e)",
                  color: "#fff",
                  padding: "12px 24px",
                  borderRadius: 8,
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: 14,
                }}
              >
                Go to team →
              </Link>
            )}
          </>
        )}

        {state === "error" && (
          <>
            <h2 style={{ color: "var(--red, #ef4444)", margin: "0 0 8px", fontSize: 20 }}>
              Invitation error
            </h2>
            <p style={{ color: "var(--text-3, #94a3b8)", margin: "0 0 24px", fontSize: 14 }}>
              {errorMsg}
            </p>
            <Link
              href="/teams"
              style={{
                color: "var(--accent, #0f766e)",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              ← Back to teams
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function AcceptTeamInvitePage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg, #0f172a)" }}>
        <div style={{ color: "var(--text-3, #94a3b8)", fontSize: 14 }}>Loading…</div>
      </div>
    }>
      <AcceptTeamInviteInner />
    </Suspense>
  );
}