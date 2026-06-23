"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/sidebar/sidebar";
import PageTitle from "@/components/page_title/page_title";
import Input from "@/components/ui/input/input";
import Button from "@/components/ui/button/button";
import { useAuth } from "@/contexts/AuthContext";
import { sendInvitation, listSentInvitations, cancelInvitation, Invitation } from "@/lib/api/invitations";
import { toast } from "sonner";
import { Mail, UserPlus, X } from "lucide-react";

export default function InvitationsPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);

  const load = () => {
    listSentInvitations()
      .then(setInvitations)
      .catch(() => {});
  };

  useEffect(() => {
    if (user?.account_type === "company") load();
  }, [user]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await sendInvitation(email.trim());
      toast.success(`Invitation sent to ${email}`);
      setEmail("");
      load();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send invitation");
    } finally {
      setLoading(false);
    }
  };

  if (user?.account_type !== "company") {
    return (
      <div className="app-shell">
        <Sidebar />
        <main className="app-content p-8">
          <PageTitle title="Invitations" />
          <p className="text-neutral-500 mt-4">Company accounts can invite professionals from here.</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-content p-8 max-w-2xl">
        <PageTitle title="Invite Professionals" />
        <p className="text-neutral-500 mb-6">
          Send email invitations to join your company workspace.
        </p>

        <form onSubmit={handleInvite} className="flex gap-3 mb-8">
          <Input
            name="email"
            type="email"
            placeholder="engineer@example.dz"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail size={16} />}
            className="flex-1"
          />
          <Button type="submit" loading={loading} className="px-5 bg-indigo-600 text-white rounded-lg">
            <UserPlus size={16} /> Invite
          </Button>
        </form>

        <h3 className="font-semibold mb-3">Sent Invitations</h3>
        <div className="space-y-2">
          {invitations.length === 0 && (
            <p className="text-neutral-400 text-sm">No invitations sent yet.</p>
          )}
          {invitations.map((inv) => (
            <div
              key={inv.id}
              className="flex items-center justify-between border border-neutral-200 rounded-lg px-4 py-3"
            >
              <div>
                <p className="font-medium text-sm">{inv.invited_email}</p>
                <p className="text-xs text-neutral-500 capitalize">{inv.status}</p>
              </div>
              {inv.status === "pending" && (
                <button
                  onClick={() => cancelInvitation(inv.id).then(load)}
                  className="text-neutral-400 hover:text-red-500"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
