"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";
import Sidebar from "@/components/sidebar/sidebar";
import PageTitle from "@/components/page_title/page_title";
import "./page.css";
import {
  getTeam,
  updateTeam,
  deleteTeam,
  addTeamMember,
  removeTeamMember,
  updateTeamMember,
  inviteMemberByEmail,
  listTeamInvitations,
  cancelTeamInvitation,
  searchUsersForTeam,
  type TeamDetailOut,
  type TeamMemberOut,
  type TeamMemberInvitationOut,
  type UserSearchResult,
} from "@/lib/api/teams";
import { getAccessToken } from "@/lib/auth-constants";

// ─── Helpers ────────────────────────────────────────────────────────────────

function displayName(m: TeamMemberOut): string {
  return m.user?.full_name || m.user?.email || `User #${m.user_id}`;
}

function avatarLetters(m: TeamMemberOut): string {
  const name = m.user?.full_name;
  if (name) {
    return name
      .split(" ")
      .map((w) => w[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return (m.user?.email?.[0] ?? "?").toUpperCase();
}

function statusColor(s: string) {
  if (s === "Active") return { bg: "var(--green-pale)", color: "var(--green)" };
  if (s === "On Hold")
    return { bg: "var(--yellow-pale)", color: "var(--yellow-dark)" };
  return { bg: "var(--accent-pale)", color: "var(--accent)" };
}

// ─── Invite by Email Modal ───────────────────────────────────────────────────

function InviteEmailModal({
  teamId,
  onClose,
  onInvited,
}: {
  teamId: number;
  onClose: () => void;
  onInvited: () => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      await inviteMemberByEmail(teamId, {
        email: email.trim(),
        role: role.trim() || undefined,
      });
      setSuccess(`Invitation sent to ${email}`);
      setEmail("");
      setRole("");
      onInvited();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to send invitation.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Invite member by email</h3>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-form">
          {error && <div className="alert-error">{error}</div>}
          {success && <div className="alert-success">{success}</div>}
          <label className="form-label">
            <span className="form-label-text">Email address *</span>
            <input
              className="form-input"
              type="email"
              placeholder="colleague@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />
          </label>
          <label className="form-label">
            <span className="form-label-text">Role (optional)</span>
            <input
              className="form-input"
              placeholder="e.g. Structural Engineer"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </label>
          <p style={{ fontSize: 12, color: "var(--text-4)", margin: 0 }}>
            They will receive an email invitation. If they already have a Passyo
            account, they will also get an in-app notification.
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? "Sending…" : "Send invitation"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Add Member by Search Modal ──────────────────────────────────────────────

function AddMemberSearchModal({
  teamId,
  onClose,
  onAdded,
}: {
  teamId: number;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [role, setRole] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchUsersForTeam(teamId, query);
        setResults(res);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [query, teamId]);

  const handleAdd = async (user: UserSearchResult) => {
    if (user.is_already_member) return;
    setAddingId(user.id);
    setError("");
    try {
      await addTeamMember(teamId, {
        user_id: user.id,
        role: role.trim() || undefined,
      });
      onAdded();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add member.");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: 520 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>Add member</h3>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-form">
          {error && <div className="alert-error">{error}</div>}
          <label className="form-label">
            <span className="form-label-text">Search by name or email</span>
            <input
              className="form-input"
              placeholder="Start typing…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </label>
          <label className="form-label">
            <span className="form-label-text">Role (optional)</span>
            <input
              className="form-input"
              placeholder="e.g. Engineer"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </label>
          {searching && (
            <p style={{ color: "var(--text-4)", fontSize: 13 }}>Searching…</p>
          )}
          {!searching && query.length >= 2 && results.length === 0 && (
            <p style={{ color: "var(--text-4)", fontSize: 13 }}>
              No users found. Try inviting by email instead.
            </p>
          )}
          {results.length > 0 && (
            <ul className="user-search-list">
              {results.map((u) => (
                <li key={u.id} className="user-search-item">
                  <div className="user-search-avatar">
                    {(u.full_name?.[0] ?? u.email[0]).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 13,
                        color: "var(--text-1)",
                      }}
                    >
                      {u.full_name || u.email}
                    </div>
                    {u.profession && (
                      <div style={{ fontSize: 11, color: "var(--text-4)" }}>
                        {u.profession}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: "var(--text-4)" }}>
                      {u.email}
                    </div>
                  </div>
                  {u.is_already_member ? (
                    <span
                      style={{
                        fontSize: 11,
                        color: "var(--text-4)",
                        padding: "3px 8px",
                        background: "var(--surface-2)",
                        borderRadius: 8,
                        border: "1px solid var(--border)",
                      }}
                    >
                      Already member
                    </span>
                  ) : (
                    <button
                      className="btn btn-primary"
                      style={{ height: 28, fontSize: 12, padding: "0 12px" }}
                      onClick={() => handleAdd(u)}
                      disabled={addingId === u.id}
                    >
                      {addingId === u.id ? "Adding…" : "Add"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Edit Team Modal ─────────────────────────────────────────────────────────

function EditTeamModal({
  team,
  onClose,
  onUpdated,
}: {
  team: TeamDetailOut;
  onClose: () => void;
  onUpdated: (t: TeamDetailOut) => void;
}) {
  const [form, setForm] = useState({
    name: team.name,
    focus: team.focus ?? "",
    department: team.department ?? "",
    location: team.location ?? "",
    status: team.status,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const updated = await updateTeam(team.id, {
        name: form.name.trim(),
        focus: form.focus.trim() || undefined,
        department: form.department.trim() || undefined,
        location: form.location.trim() || undefined,
        status: form.status,
      });
      onUpdated({ ...team, ...updated });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update team.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Edit team</h3>
          <button className="modal-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-form">
          {error && <div className="alert-error">{error}</div>}
          {[
            { label: "Team name *", key: "name", placeholder: "Team name" },
            {
              label: "Focus",
              key: "focus",
              placeholder: "What does this team handle?",
            },
            {
              label: "Department",
              key: "department",
              placeholder: "e.g. Operations",
            },
            {
              label: "Location",
              key: "location",
              placeholder: "e.g. West Site Office",
            },
          ].map(({ label, key, placeholder }) => (
            <label key={key} className="form-label">
              <span className="form-label-text">{label}</span>
              <input
                className="form-input"
                placeholder={placeholder}
                value={(form as Record<string, string>)[key]}
                onChange={(e) => set(key, e.target.value)}
              />
            </label>
          ))}
          <label className="form-label">
            <span className="form-label-text">Status</span>
            <select
              className="form-select"
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option>Active</option>
              <option>Planning</option>
              <option value="On Hold">On Hold</option>
            </select>
          </label>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={loading}
            >
              {loading ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Member Row ──────────────────────────────────────────────────────────────

function MemberRow({
  member,
  isCurrentUserAdmin,
  currentUserId,
  onRemove,
  onToggleAdmin,
  onRoleChange,
}: {
  member: TeamMemberOut;
  isCurrentUserAdmin: boolean;
  currentUserId: number;
  onRemove: (m: TeamMemberOut) => void;
  onToggleAdmin: (m: TeamMemberOut) => void;
  onRoleChange: (m: TeamMemberOut, role: string) => void;
}) {
  const [editingRole, setEditingRole] = useState(false);
  const [roleVal, setRoleVal] = useState(member.role ?? "");

  const isMe = member.user_id === currentUserId;

  return (
    <div className="member-row">
      <div className="member-avatar-sm">{avatarLetters(member)}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="member-name">
          {displayName(member)}
          {isMe && <span className="badge-you">You</span>}
          {member.is_admin && <span className="badge-admin">Admin</span>}
        </div>
        {member.user?.profession && (
          <div className="member-profession">{member.user.profession}</div>
        )}
        <div className="member-email">{member.user?.email}</div>
      </div>

      {editingRole ? (
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <input
            className="form-input"
            style={{ height: 28, fontSize: 12, width: 140 }}
            value={roleVal}
            onChange={(e) => setRoleVal(e.target.value)}
            autoFocus
          />
          <button
            className="btn btn-primary"
            style={{ height: 28, fontSize: 12, padding: "0 10px" }}
            onClick={() => {
              onRoleChange(member, roleVal);
              setEditingRole(false);
            }}
          >
            ✓
          </button>
          <button
            className="btn btn-ghost"
            style={{ height: 28, fontSize: 12, padding: "0 8px" }}
            onClick={() => {
              setRoleVal(member.role ?? "");
              setEditingRole(false);
            }}
          >
            ✕
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {member.role && <span className="role-chip">{member.role}</span>}
          {isCurrentUserAdmin && (
            <div className="member-actions">
              <button
                className="icon-btn"
                title="Edit role"
                onClick={() => setEditingRole(true)}
              >
                ✏️
              </button>
              {!isMe && (
                <>
                  <button
                    className="icon-btn"
                    title={member.is_admin ? "Remove admin" : "Make admin"}
                    onClick={() => onToggleAdmin(member)}
                  >
                    {member.is_admin ? "⬇" : "⬆"}
                  </button>
                  <button
                    className="icon-btn icon-btn-danger"
                    title="Remove from team"
                    onClick={() => onRemove(member)}
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
          )}
          {isMe && !isCurrentUserAdmin && (
            <button
              className="btn btn-ghost"
              style={{
                height: 26,
                fontSize: 11,
                color: "var(--red)",
                borderColor: "var(--red)",
              }}
              onClick={() => onRemove(member)}
            >
              Leave
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Pending Invitations Panel ───────────────────────────────────────────────

function PendingInvitationsPanel({
  teamId,
  isAdmin,
  refreshTrigger,
}: {
  teamId: number;
  isAdmin: boolean;
  refreshTrigger: number;
}) {
  const [invites, setInvites] = useState<TeamMemberInvitationOut[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState<number | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    setLoading(true);
    listTeamInvitations(teamId)
      .then(setInvites)
      .catch(() => setInvites([]))
      .finally(() => setLoading(false));
  }, [teamId, isAdmin, refreshTrigger]);

  const handleCancel = async (id: number) => {
    setCancelling(id);
    try {
      await cancelTeamInvitation(teamId, id);
      setInvites((prev) => prev.filter((i) => i.id !== id));
    } finally {
      setCancelling(null);
    }
  };

  if (!isAdmin || loading || invites.length === 0) return null;

  return (
    <div className="details-card" style={{ marginTop: 20 }}>
      <h3 className="card-section-title">
        Pending Invitations ({invites.length})
      </h3>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {invites.map((inv) => (
          <div key={inv.id} className="invite-row">
            <div>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 13,
                  color: "var(--text-1)",
                }}
              >
                {inv.invited_email}
              </div>
              {inv.role && (
                <div style={{ fontSize: 11, color: "var(--text-4)" }}>
                  {inv.role}
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span
                style={{
                  fontSize: 11,
                  color: "var(--yellow-dark)",
                  background: "var(--yellow-pale)",
                  padding: "2px 8px",
                  borderRadius: 8,
                }}
              >
                Pending
              </span>
              <button
                className="btn btn-ghost"
                style={{
                  height: 26,
                  fontSize: 11,
                  color: "var(--red)",
                  borderColor: "var(--red)",
                }}
                onClick={() => handleCancel(inv.id)}
                disabled={cancelling === inv.id}
              >
                {cancelling === inv.id ? "…" : "Cancel"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TeamDetailPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { teamId } = useParams<{ teamId: string }>();
  const router = useRouter();

  // Parse and validate the ID
  const id = teamId ? Number(teamId) : 0;
  const isValidId = !isNaN(id) && id > 0;

  const [team, setTeam] = useState<TeamDetailOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inviteRefresh, setInviteRefresh] = useState(0);

  // Modals
  const [showInviteEmail, setShowInviteEmail] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Current user ID from JWT (stored in localStorage by auth flow)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  useEffect(() => {
    // Decode JWT to get user id
    if (typeof window !== "undefined") {
      const token = getAccessToken();
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split(".")[1]));
          setCurrentUserId(Number(payload.sub));
        } catch {
          // ignore
        }
      }
    }
  }, []);

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // Only load if authenticated and ID is valid
      if (!isAuthenticated || !isValidId) {
        setTeam(null);
        if (!isValidId) setError("Invalid team ID");
        return;
      }
      const data = await getTeam(id);
      setTeam(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load team.");
      setTeam(null);
    } finally {
      setLoading(false);
    }
  }, [id, isValidId, isAuthenticated]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const isAdmin =
    team !== null &&
    currentUserId !== null &&
    team.members.some((m) => m.user_id === currentUserId && m.is_admin);

  const handleRemoveMember = async (member: TeamMemberOut) => {
    if (
      !confirm(
        member.user_id === currentUserId
          ? "Leave this team? You will lose access."
          : `Remove ${displayName(member)} from the team?`,
      )
    )
      return;
    try {
      await removeTeamMember(id, member.user_id);
      if (member.user_id === currentUserId) {
        router.push("/teams");
        return;
      }
      setTeam((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.filter((m) => m.user_id !== member.user_id),
            }
          : prev,
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to remove member.");
    }
  };

  const handleToggleAdmin = async (member: TeamMemberOut) => {
    try {
      const updated = await updateTeamMember(id, member.user_id, {
        is_admin: !member.is_admin,
      });
      setTeam((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.map((m) =>
                m.user_id === member.user_id ? { ...m, ...updated } : m,
              ),
            }
          : prev,
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update member.");
    }
  };

  const handleRoleChange = async (member: TeamMemberOut, role: string) => {
    try {
      const updated = await updateTeamMember(id, member.user_id, {
        role: role || undefined,
      });
      setTeam((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.map((m) =>
                m.user_id === member.user_id ? { ...m, ...updated } : m,
              ),
            }
          : prev,
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update role.");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTeam(id);
      router.push("/teams");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete team.");
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (authLoading || loading || !isValidId) {
    return (
      <div className="team-details-shell app-shell">
        <Sidebar />
        <main className="app-content" style={{ padding: 40 }}>
          <div className="teams-loading">Loading team…</div>
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="team-details-shell app-shell">
        <Sidebar />
        <main className="app-content" style={{ padding: 40 }}>
          <p style={{ color: "var(--red)" }}>
            Please log in to view this team.
          </p>
          <Link
            href="/auth/login"
            style={{ color: "var(--accent)", fontSize: 14 }}
          >
            ← Go to login
          </Link>
        </main>
      </div>
    );
  }

  if (error || !team) {
    return (
      <div className="team-details-shell app-shell">
        <Sidebar />
        <main className="app-content" style={{ padding: 40 }}>
          <p style={{ color: "var(--red)" }}>{error || "Team not found."}</p>
          <Link href="/teams" style={{ color: "var(--accent)", fontSize: 14 }}>
            ← Back to teams
          </Link>
        </main>
      </div>
    );
  }

  const sc = statusColor(team.status);
  const admins = team.members.filter((m) => m.is_admin);
  const regularMembers = team.members.filter((m) => !m.is_admin);

  return (
    <div className="team-details-shell app-shell">
      <Sidebar />
      <main
        className="team-details-content app-content"
        style={{ padding: "28px 36px" }}
      >
        {/* ── Breadcrumb ── */}
        <div style={{ marginBottom: 8 }}>
          <Link
            href="/teams"
            style={{
              color: "var(--text-4)",
              fontSize: 13,
              textDecoration: "none",
            }}
          >
            ← Teams
          </Link>
        </div>

        {/* ── Header ── */}
        <div className="team-details-header">
          <div>
            <PageTitle title={team.name} />
            {team.username && (
              <span style={{ fontSize: 12, color: "var(--text-4)" }}>
                @{team.username}
              </span>
            )}
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            {isAdmin && (
              <>
                <button
                  className="btn btn-ghost"
                  style={{ height: 32, fontSize: 13 }}
                  onClick={() => setShowAddMember(true)}
                >
                  + Add Member
                </button>
                <button
                  className="btn btn-ghost"
                  style={{ height: 32, fontSize: 13 }}
                  onClick={() => setShowInviteEmail(true)}
                >
                  ✉ Invite by Email
                </button>
                <button
                  className="btn btn-ghost"
                  style={{ height: 32, fontSize: 13 }}
                  onClick={() => setShowEdit(true)}
                >
                  ✏️ Edit
                </button>
                <button
                  className="btn btn-ghost"
                  style={{
                    height: 32,
                    fontSize: 13,
                    color: "var(--red)",
                    borderColor: "var(--red)",
                  }}
                  onClick={() => setShowDeleteConfirm(true)}
                >
                  🗑 Delete
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── KPI Row ── */}
        <div className="kpi-row">
          {[
            { label: "Status", value: team.status, color: sc.color, bg: sc.bg },
            { label: "Members", value: String(team.member_count) },
            { label: "Projects", value: String(team.project_count) },
            { label: "Department", value: team.department || "—" },
            { label: "Location", value: team.location || "—" },
          ].map((item) => (
            <div
              key={item.label}
              className="kpi-card"
              style={
                item.bg ? { background: item.bg, borderColor: item.color } : {}
              }
            >
              <div className="kpi-label">{item.label}</div>
              <div
                className="kpi-value"
                style={{ fontSize: 16, color: item.color ?? "var(--text-1)" }}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* ── Focus ── */}
        {team.focus && (
          <div className="details-card" style={{ marginBottom: 20 }}>
            <p
              style={{
                margin: 0,
                fontSize: 14,
                color: "var(--text-2)",
                lineHeight: 1.6,
              }}
            >
              {team.focus}
            </p>
          </div>
        )}

        {/* ── Admins ── */}
        {admins.length > 0 && (
          <div className="details-card" style={{ marginBottom: 16 }}>
            <h3 className="card-section-title">Admins ({admins.length})</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {admins.map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  isCurrentUserAdmin={isAdmin}
                  currentUserId={currentUserId ?? -1}
                  onRemove={handleRemoveMember}
                  onToggleAdmin={handleToggleAdmin}
                  onRoleChange={handleRoleChange}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── Members ── */}
        <div className="details-card" style={{ marginBottom: 16 }}>
          <h3 className="card-section-title">
            Members ({regularMembers.length})
          </h3>
          {regularMembers.length === 0 ? (
            <p className="empty-text">
              No regular members yet.{" "}
              {isAdmin && (
                <button
                  className="link-btn"
                  onClick={() => setShowAddMember(true)}
                >
                  Add a member
                </button>
              )}
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {regularMembers.map((m) => (
                <MemberRow
                  key={m.id}
                  member={m}
                  isCurrentUserAdmin={isAdmin}
                  currentUserId={currentUserId ?? -1}
                  onRemove={handleRemoveMember}
                  onToggleAdmin={handleToggleAdmin}
                  onRoleChange={handleRoleChange}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── Pending Invitations ── */}
        <PendingInvitationsPanel
          teamId={id}
          isAdmin={isAdmin}
          refreshTrigger={inviteRefresh}
        />
      </main>

      {/* ── Modals ── */}
      {showInviteEmail && (
        <InviteEmailModal
          teamId={id}
          onClose={() => setShowInviteEmail(false)}
          onInvited={() => setInviteRefresh((n) => n + 1)}
        />
      )}

      {showAddMember && (
        <AddMemberSearchModal
          teamId={id}
          onClose={() => setShowAddMember(false)}
          onAdded={loadTeam}
        />
      )}

      {showEdit && (
        <EditTeamModal
          team={team}
          onClose={() => setShowEdit(false)}
          onUpdated={setTeam}
        />
      )}

      {showDeleteConfirm && (
        <div
          className="modal-overlay"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="modal-box"
            style={{ maxWidth: 400 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>Delete team</h3>
              <button
                className="modal-close"
                onClick={() => setShowDeleteConfirm(false)}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: "0 0 8px" }}>
              <p
                style={{
                  color: "var(--text-2)",
                  fontSize: 14,
                  margin: "0 0 20px",
                }}
              >
                Are you sure you want to delete <strong>{team.name}</strong>?
                This action cannot be undone and will remove all team members
                and project associations.
              </p>
              <div
                style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}
              >
                <button
                  className="btn btn-ghost"
                  onClick={() => setShowDeleteConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  style={{
                    background: "var(--red)",
                    borderColor: "var(--red)",
                  }}
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? "Deleting…" : "Delete team"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
