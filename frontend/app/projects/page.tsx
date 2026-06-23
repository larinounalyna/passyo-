"use client";

import { useMemo, useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import CreateProjectButton from "@/components/create_project_button/create_projectbutton";
import "./page.css";
import PageTitle from "@/components/page_title/page_title";
import PageNavigationList from "@/components/page_navigation/page_navigation";
import Sidebar from "@/components/sidebar/sidebar";
import SearchBar from "@/components/search-bar/search-bar";
import PageSection from "@/components/page_section/page_section";
import ReadyTemplateCards from "@/components/ready_template_cards/ready_template_cards";
import ProjectCard from "@/components/project_card/project_card";
import { getProjects, type ProjectOut } from "@/lib/api/projects";

function EmptyProjects({ onCreated }: { onCreated: () => void }) {
  return (
    <div>
      <div className="projects-empty">
        <h2>Aucun projet</h2>
        <p>
          Cette page affichera vos projets une fois créés ou partagés avec vous.
        </p>
        <CreateProjectButton onCreated={onCreated} />
      </div>
      <PageSection sectionName="Modèles prêts à l'emploi" />
      <div className="projects-templates">
        {[1, 2, 3].map((i) => (
          <ReadyTemplateCards
            key={i}
            projectName="Modèle de gestion de projet"
            projectDescription="Démarrez votre projet avec notre modèle complet de gestion de chantier."
            projecticon="/file.svg"
          />
        ))}
      </div>
    </div>
  );
}

function ProjectsList({
  projectList = [],
  hasProjects = true,
  onCreated,
}: {
  projectList?: ProjectOut[];
  hasProjects?: boolean;
  onCreated: () => void;
}) {
  if (!hasProjects) return <EmptyProjects onCreated={onCreated} />;
  return (
    <div>
      <div className="projects-header-actions">
        <CreateProjectButton onCreated={onCreated} />
      </div>
      <div className="projects-grid">
        {projectList.map((p) => (
          <ProjectCard
            key={p.id}
            project={{
              id: String(p.id),
              name: p.name,
              description: p.description,
              status: p.status,
              location: p.location,
              progress: p.progress ?? 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Projects() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [activePage, setActivePage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [projects, setProjects] = useState<ProjectOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setProjects([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    getProjects()
      .then((data) => setProjects(data || []))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [refreshTrigger, isAuthenticated]);

  const filteredProjects = useMemo(() => {
    let result = projects;
    if (activePage === 1)
      result = result.filter((p) =>
        ["active", "on_track", "risk"].includes(p.status),
      );
    if (activePage === 2)
      result = result.filter((p) => p.status === "completed");
    const q = searchQuery.trim().toLowerCase();
    if (q)
      result = result.filter((p) =>
        [p.name, p.description || "", p.status, p.location || ""]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    return result;
  }, [searchQuery, activePage, projects]);

  const handleProjectCreated = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  if (loading || authLoading) {
    return (
      <div className="projects-page-shell app-shell">
        <Sidebar />
        <div className="projects-content app-content flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="projects-page-shell app-shell">
      <Sidebar />
      <div className="projects-content app-content">
        <div className="page-header-block">
          <PageTitle title="Projets" />
          <div className="projects-header-navigation flex items-center justify-between w-full mt-4">
            <div className="project-navigation flex-1">
              <PageNavigationList
                pageList={[
                  { pageName: "Tous les projets", pageref: 0 },
                  { pageName: "En cours", pageref: 1 },
                  { pageName: "Terminés", pageref: 2 },
                ]}
                activePage={activePage}
                onPageClick={setActivePage}
              />
            </div>
            <div className="search-wrapper ml-4">
              <SearchBar value={searchQuery} onChange={setSearchQuery} />
            </div>
          </div>
        </div>
        <ProjectsList
          projectList={filteredProjects}
          hasProjects={projects.length > 0}
          onCreated={handleProjectCreated}
        />
      </div>
    </div>
  );
}

export default Projects;