"use client";

/**
 * ProjectTeamInvitations.tsx
 *
 * Displays the list of team invitations for a project (pending / accepted / declined).
 * Used inside the project detail / "Suivi" section.
 *
 * Props:
 *   projectId  – the project whose invitations to load
 *   isChef     – if true, shows "Invite More Teams" button
 */

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Plus,
  Loader2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import {
  getProjectTeamInvitations,
  assignTeamsToProject,
  type ProjectTeamInvitation,
  type TeamAssignmentResult,
} from "@/lib/api/projects";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  projectId: string;
  isChef?: boolean;
}

// ── Status badge helper ───────────────────────────────────────────────────────

function StatusBadge({ status }: { status: "pending" | "accepted" | "declined" }) {
  if (status === "accepted") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
        <CheckCircle2 size={12} /> Accepted
      </span>
    );
  }
  if (status === "declined") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
        <XCircle size={12} /> Declined
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400">
      <Clock size={12} /> Pending
    </span>
  );
}

// ── InviteMoreModal ───────────────────────────────────────────────────────────

function InviteMoreModal({
  projectId,
  onDone,
}: {
  projectId: string;
  onDone: (results: TeamAssignmentResult[]) => void;
}) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const usernames = input
      .split(/[\s,]+/)
      .map((s) => s.trim().replace(/^@/, ""))
      .filter(Boolean);

    if (usernames.length === 0) {
      setError("Please enter at least one team username.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const results = await assignTeamsToProject(projectId, usernames);
      onDone(results);
    } catch (err: any) {
      setError(err?.message || "Failed to send invitations.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 p-4 border border-blue-200 dark:border-blue-800 rounded-xl bg-blue-50 dark:bg-blue-900/10 space-y-3">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Enter team usernames (comma or space separated):
      </p>
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="@foundation-team, @electrical-crew"
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSubmit();
        }}
      />
      {error && (
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-xs">
          <AlertCircle size={13} />
          {error}
        </div>
      )}
      <div className="flex gap-2 justify-end">
        <button
          onClick={() => onDone([])}
          className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Send Invitations
        </button>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function ProjectTeamInvitations({ projectId, isChef = false }: Props) {
  const [invitations, setInvitations] = useState<ProjectTeamInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInviteMore, setShowInviteMore] = useState(false);
  const [inviteResults, setInviteResults] = useState<TeamAssignmentResult[]>([]);

  const loadInvitations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProjectTeamInvitations(projectId);
      setInvitations(data);
    } catch {
      setError("Could not load team invitations.");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadInvitations();
  }, [loadInvitations]);

  const handleInviteMoreDone = (results: TeamAssignmentResult[]) => {
    setShowInviteMore(false);
    if (results.length > 0) {
      setInviteResults(results);
      loadInvitations(); // refresh list
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-blue-500" />
          <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
            Team Invitations
          </h3>
          {!loading && (
            <span className="text-xs text-gray-400 dark:text-gray-500">
              ({invitations.length})
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadInvitations}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
          {isChef && (
            <button
              onClick={() => {
                setShowInviteMore((v) => !v);
                setInviteResults([]);
              }}
              className="flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
            >
              <Plus size={14} />
              Invite Teams
            </button>
          )}
        </div>
      </div>

      {/* Invite-more form */}
      {showInviteMore && isChef && (
        <div className="px-5">
          <InviteMoreModal projectId={projectId} onDone={handleInviteMoreDone} />
        </div>
      )}

      {/* Invite results flash */}
      {inviteResults.length > 0 && (
        <div className="px-5 pt-3 space-y-1">
          {inviteResults.map((r, i) => (
            <div
              key={i}
              className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg ${
                r.status === "not_found"
                  ? "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400"
                  : "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400"
              }`}
            >
              {r.status === "not_found" ? (
                <AlertCircle size={12} />
              ) : (
                <CheckCircle2 size={12} />
              )}
              <span>
                <span className="font-medium">@{r.username}</span>
                {" — "}
                {r.status === "not_found"
                  ? "Team not found"
                  : r.status === "already_accepted"
                  ? "Already a member"
                  : "Invitation sent"}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="p-5">
        {loading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="animate-spin text-blue-500" size={22} />
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 text-red-500 text-sm py-4">
            <AlertCircle size={16} />
            {error}
          </div>
        ) : invitations.length === 0 ? (
          <div className="text-center py-8 text-gray-400 dark:text-gray-500">
            <Users size={36} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">No teams invited yet.</p>
            {isChef && (
              <p className="text-xs mt-1">
                Use "Invite Teams" above to add teams to this project.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-gray-50 dark:bg-gray-800/50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {inv.team?.name?.charAt(0).toUpperCase() ?? "T"}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900 dark:text-white text-sm truncate">
                      {inv.team?.name ?? inv.team_id}
                    </div>
                    {inv.team?.username && (
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        @{inv.team.username}
                      </div>
                    )}
                  </div>
                </div>
                <StatusBadge status={inv.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
