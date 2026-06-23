"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import "./page.css";
import Sidebar from "@/components/sidebar/sidebar";
import PageTitle from "@/components/page_title/page_title";
import SearchBar from "@/components/search-bar/search-bar";
import {
  getTeams,
  createTeam,
  type TeamOut,
  type TeamCreate,
} from "@/lib/api/teams";

// ─── Helpers ────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

// ─── Create Team Modal ───────────────────────────────────────────────────────

interface CreateTeamModalProps {
  onClose: () => void;
  onCreate: (team: TeamOut) => void;
}

function CreateTeamModal({ onClose, onCreate }: CreateTeamModalProps) {
  const [form, setForm] = useState<TeamCreate>({
    name: "",
    username: "",
    focus: "",
    department: "",
    location: "",
    status: "Active",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof TeamCreate, v: string) =>
    setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async () => {
    if (!form.name.trim()) {
      setError("Team name is required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const payload: TeamCreate = {
        name: form.name.trim(),
        username: form.username?.trim() || undefined,
        focus: form.focus?.trim() || undefined,
        department: form.department?.trim() || undefined,
        location: form.location?.trim() || undefined,
        status: form.status as TeamCreate["status"],
      };
      const created = await createTeam(payload);
      onCreate(created);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create team.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Create team</h3>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-form">
          {error && (
            <div
              style={{
                background: "var(--red-pale)",
                color: "var(--red)",
                border: "1px solid var(--red)",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          <label className="form-label">
            <span className="form-label-text">Team name *</span>
            <input
              className="form-input"
              placeholder="e.g. MEP Division"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </label>

          <label className="form-label">
            <span className="form-label-text">Username (unique handle)</span>
            <div style={{ position: "relative" }}>
              <span
                style={{
                  position: "absolute",
                  left: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-4)",
                  fontSize: 13,
                }}
              >
                @
              </span>
              <input
                className="form-input"
                style={{ paddingLeft: 24 }}
                placeholder="mep-division"
                value={form.username}
                onChange={(e) =>
                  set(
                    "username",
                    e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""),
                  )
                }
              />
            </div>
          </label>

          <label className="form-label">
            <span className="form-label-text">Focus / description</span>
            <input
              className="form-input"
              placeholder="What does this team handle?"
              value={form.focus}
              onChange={(e) => set("focus", e.target.value)}
            />
          </label>

          <label className="form-label">
            <span className="form-label-text">Department</span>
            <input
              className="form-input"
              placeholder="e.g. Operations"
              value={form.department}
              onChange={(e) => set("department", e.target.value)}
            />
          </label>

          <label className="form-label">
            <span className="form-label-text">Location</span>
            <input
              className="form-input"
              placeholder="e.g. West Site Office"
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
            />
          </label>

          <label className="form-label">
            <span className="form-label-text">Status</span>
            <select
              className="form-select"
              value={form.status}
              onChange={(e) =>
                set("status", e.target.value as TeamCreate["status"])
              }
            >
              <option value="Active">Active</option>
              <option value="Planning">Planning</option>
              <option value="On Hold">On Hold</option>
            </select>
          </label>

          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "Creating…" : "Create team"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Team Card ───────────────────────────────────────────────────────────────

function TeamCard({ team }: { team: TeamOut }) {
  const statusSlug = team.status.toLowerCase().replace(" ", "-");

  // Generate placeholder initials for member avatars
  const avatarCount = Math.min(team.member_count, 4);
  const extras = team.member_count > 4 ? team.member_count - 4 : 0;

  return (
    <article className="team-card">
      <div className="team-card-top">
        <div>
          <h2>{team.name}</h2>
          {team.username && (
            <span style={{ fontSize: 11, color: "var(--text-4)" }}>
              @{team.username}
            </span>
          )}
        </div>
        <span className={`team-status ${statusSlug}`}>{team.status}</span>
      </div>

      {team.focus && <p className="team-focus">{team.focus}</p>}

      <div className="team-meta-row">
        <div className="team-meta-item">
          <span className="team-meta-label">Projects</span>
          <span className="team-meta-value">{team.project_count}</span>
        </div>
        <div className="team-meta-item">
          <span className="team-meta-label">Members</span>
          <span className="team-meta-value">{team.member_count}</span>
        </div>
        <div className="team-meta-item">
          <span className="team-meta-label">Updated</span>
          <span className="team-meta-value" style={{ fontSize: 12 }}>
            {timeAgo(team.updated_at)}
          </span>
        </div>
      </div>

      <div className="team-card-footer">
        <div className="member-stack">
          {Array.from({ length: avatarCount }).map((_, i) => (
            <span key={i} className="member-chip">
              {String.fromCharCode(65 + i)}
            </span>
          ))}
          {extras > 0 && <span className="member-chip">+{extras}</span>}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {team.department && (
            <span
              style={{
                fontSize: 11,
                color: "var(--text-4)",
                padding: "4px 8px",
                background: "var(--surface-2)",
                borderRadius: 6,
                border: "1px solid var(--border)",
                alignSelf: "center",
              }}
            >
              {team.department}
            </span>
          )}
          <Link
            href={`/teams/${team.id}`}
            className="btn btn-ghost"
            style={{ height: 30, fontSize: 12 }}
          >
            Open →
          </Link>
        </div>
      </div>
    </article>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState({
  hasQuery,
  onCreateClick,
}: {
  hasQuery: boolean;
  onCreateClick: () => void;
}) {
  return (
    <div className="teams-empty">
      {hasQuery ? (
        <>
          <h2>No teams found</h2>
          <p>Try a different keyword or clear the filter.</p>
        </>
      ) : (
        <>
          <h2>No teams yet</h2>
          <p>
            Create your first team to start collaborating with your colleagues.
          </p>
          <button
            className="btn btn-primary"
            style={{ marginTop: 16 }}
            onClick={onCreateClick}
          >
            + Create Team
          </button>
        </>
      )}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function TeamsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [teams, setTeams] = useState<TeamOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const loadTeams = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // Only fetch if authenticated
      if (!isAuthenticated) {
        setTeams([]);
        setLoading(false);
        return;
      }
      const data = await getTeams();
      setTeams(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load teams.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter((t) =>
      [t.name, t.focus ?? "", t.status, t.department ?? "", t.username ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [query, teams]);

  const handleCreated = (newTeam: TeamOut) => {
    setTeams((prev) => [newTeam, ...prev]);
  };

  return (
    <div className="teams-page-shell app-shell">
      <Sidebar />

      <main className="teams-content app-content">
        <div className="page-header-block">
          <PageTitle title="Teams" />
          <div className="teams-actions">
            <SearchBar value={query} onChange={setQuery} />
            <button
              className="btn btn-primary"
              onClick={() => setShowCreate(true)}
            >
              + Create Team
            </button>
          </div>
        </div>

        {loading || authLoading ? (
          <div
            style={{
              padding: "48px 20px",
              textAlign: "center",
              color: "var(--text-3)",
            }}
          >
            Loading teams…
          </div>
        ) : error ? (
          <div
            style={{
              padding: "32px 20px",
              textAlign: "center",
              color: "var(--red)",
              background: "var(--red-pale)",
              borderRadius: 10,
              border: "1px solid var(--red)",
            }}
          >
            {error}
            <br />
            <button
              className="btn btn-ghost"
              style={{ marginTop: 12 }}
              onClick={loadTeams}
            >
              Retry
            </button>
          </div>
        ) : filtered.length > 0 ? (
          <section className="teams-grid">
            {filtered.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </section>
        ) : (
          <EmptyState
            hasQuery={query.trim().length > 0}
            onCreateClick={() => setShowCreate(true)}
          />
        )}
      </main>

      {showCreate && (
        <CreateTeamModal
          onClose={() => setShowCreate(false)}
          onCreate={handleCreated}
        />
      )}
    </div>
  );
}
