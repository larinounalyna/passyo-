"use client";

import React, { createContext, useContext, useState } from "react";
import type { ProjectOut } from "@/lib/api/projects";

export type ProjectWithMembers = ProjectOut & {
  members?: ProjectMember[];
  // Suivi extra fields
  maitre_oeuvre?: string;
  maitre_ouvrage?: string;
  entreprise_realisation?: string;
  construction_system?: string;
  block_number?: number;
  num_floors?: number;
  working_hours_per_day?: number;
  work_shifts?: string;
  working_days?: string;
  concrete_curing_duration?: number;
};

export interface ProjectMember {
  id: number;
  user_id?: number;
  name?: string;
  family_name?: string;
  username?: string;
  email?: string;
}

interface ProjectContextType {
  project: ProjectWithMembers | null;
  loading: boolean;
  error: string | null;
  refreshProject: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

// ─── MOCK PROJECT ─────────────────────────────────────────────────────────
const MOCK_PROJECT: ProjectWithMembers = {
  id: 1,
  name: "Skyline Plaza Phase II",
  description: "High-rise residential complex, 24 floors. Zone A & B structural works in progress.",
  location: "Alger Centre, Hydra",
  status: "active",
  progress: 72,
  budget: 850000000,
  budget_used: 578000000,
  estimated_cost: 860000000,
  estimated_duration_days: 540,
  start_date: "2024-03-01",
  end_date: "2025-09-15",
  company_id: 1,
  created_by: 1,
  project_chef_id: 2,
  created_at: "2024-01-15T08:00:00Z",
  updated_at: "2026-06-20T14:30:00Z",
  // Suivi fields
  maitre_oeuvre: "Arch. Bureau Atlas — Alger",
  maitre_ouvrage: "OPGI Alger (Office de Promotion et de Gestion Immobilière)",
  entreprise_realisation: "COSIDER Construction S.p.A.",
  construction_system: "Béton armé coulé en place",
  block_number: 3,
  num_floors: 24,
  working_hours_per_day: 9,
  work_shifts: "1 × 9h (journée)",
  working_days: "Lundi,Mardi,Mercredi,Jeudi,Vendredi",
  concrete_curing_duration: 28,
  members: [
    { id: 1, user_id: 1, name: "Karim", family_name: "Bensalem", username: "k.bensalem", email: "k.bensalem@cosider.dz" },
    { id: 2, user_id: 2, name: "Amina", family_name: "Zerrouki", username: "a.zerrouki", email: "a.zerrouki@cosider.dz" },
    { id: 3, user_id: 3, name: "Mourad", family_name: "Aït Hamou", username: "m.aithamou", email: "m.aithamou@cosider.dz" },
    { id: 4, user_id: 4, name: "Samira", family_name: "Hamdani", username: "s.hamdani", email: "s.hamdani@cosider.dz" },
    { id: 5, user_id: 5, name: "Yacine", family_name: "Boulahia", username: "y.boulahia", email: "y.boulahia@cosider.dz" },
  ],
};

export function ProjectProvider({
  projectId,
  children,
}: {
  projectId: string;
  children: React.ReactNode;
}) {
  // Always resolve immediately with mock data — no API call needed for demo
  const [project] = useState<ProjectWithMembers>(MOCK_PROJECT);

  const refreshProject = async () => {
    // no-op in mock mode
  };

  return (
    <ProjectContext.Provider value={{ project, loading: false, error: null, refreshProject }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProject must be used within ProjectProvider");
  return ctx;
}
