"use client";

/**
 * CreateProjectButton - Enhanced Multi-Step Form
 *
 * Steps:
 * 0 = General Project Information (name, description, location, budget, dates)
 * 1 = Primary Stakeholders (team selection)
 * 2 = Technical Specifications (technical fields)
 * 3 = Building Structure (building info)
 * 4 = Project Documents (file uploads)
 * 5 = Project Résumé (summary/review before creating)
 */

import { useState, useEffect } from "react";
import {
  X,
  Plus,
  ChevronRight,
  ChevronLeft,
  Users,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  BookOpen,
} from "lucide-react";
import { createProject, type TeamAssignmentResult } from "@/lib/api/projects";
// FIX: `Team` was never exported from teams.ts — the correct type is `TeamOut`
import { getTeams, type TeamOut } from "@/lib/api/teams";

interface CreateProjectButtonProps {
  onCreated?: (projectId?: number) => void;
}

interface ProjectFormData {
  // Step 0: General
  name: string;
  description: string;
  location: string;
  budget: string;
  startDate: string;
  endDate: string;
  workingDays: string[];

  // Step 1: Teams
  selectedTeamUsernames: string[];

  // Step 2: Technical
  technicalDescription: string;
  technicalRequirements: string;
  estimatedDuration: string;

  // Step 3: Building Structure
  buildingName: string;
  numberOfFloors: string;
  totalArea: string;
  buildingType: string;

  // Step 4: Documents
  documents: File[];
}

const STEP_TITLES = [
  "General Project Information",
  "Primary Stakeholders",
  "Technical Specifications",
  "Building Structure",
  "Project Documents",
  "Project Résumé",
];

export default function CreateProjectButton({
  onCreated,
}: CreateProjectButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form data
  const [formData, setFormData] = useState<ProjectFormData>({
    name: "",
    description: "",
    location: "",
    budget: "",
    startDate: "",
    endDate: "",
    workingDays: [],
    selectedTeamUsernames: [],
    technicalDescription: "",
    technicalRequirements: "",
    estimatedDuration: "",
    buildingName: "",
    numberOfFloors: "",
    totalArea: "",
    buildingType: "",
    documents: [],
  });

  // FIX: correct type is TeamOut, not Team
  const [availableTeams, setAvailableTeams] = useState<TeamOut[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(false);

  // Result after creation
  const [teamResults, setTeamResults] = useState<TeamAssignmentResult[]>([]);
  const [createdProjectId, setCreatedProjectId] = useState<number | null>(null);

  // Load teams when modal opens and user reaches step 1
  useEffect(() => {
    if (isOpen && step === 1) {
      setTeamsLoading(true);
      getTeams()
        .then((teams) => setAvailableTeams(teams))
        .catch(() => setAvailableTeams([]))
        .finally(() => setTeamsLoading(false));
    }
  }, [isOpen, step]);

  const resetForm = () => {
    setStep(0);
    setError(null);
    setFormData({
      name: "",
      description: "",
      location: "",
      budget: "",
      startDate: "",
      endDate: "",
      workingDays: [],
      selectedTeamUsernames: [],
      technicalDescription: "",
      technicalRequirements: "",
      estimatedDuration: "",
      buildingName: "",
      numberOfFloors: "",
      totalArea: "",
      buildingType: "",
      documents: [],
    });
    setTeamResults([]);
    setCreatedProjectId(null);
  };

  const handleClose = () => {
    setIsOpen(false);
    resetForm();
  };

  const updateFormData = (field: keyof ProjectFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleTeam = (username: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedTeamUsernames: prev.selectedTeamUsernames.includes(username)
        ? prev.selectedTeamUsernames.filter((u) => u !== username)
        : [...prev.selectedTeamUsernames, username],
    }));
  };

  const handleOpenModal = () => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("access_token");
      if (!token) {
        alert("You must be logged in to create a project. Please login first.");
        return;
      }
    }
    setIsOpen(true);
  };

  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 0) {
      if (!formData.name.trim()) {
        setError("Project name is required.");
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (!validateStep(step)) return;
    setError(null);
    if (step < STEP_TITLES.length - 1) {
      setStep(step + 1);
    }
  };

  const handlePrevStep = () => {
    setError(null);
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      setError("Project name is required.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await createProject({
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        location: formData.location.trim() || undefined,
        budget: formData.budget ? parseFloat(formData.budget) : undefined,
        start_date: formData.startDate || undefined,
        end_date: formData.endDate || undefined,
        team_usernames:
          formData.selectedTeamUsernames.length > 0
            ? formData.selectedTeamUsernames
            : undefined,
      });

      setCreatedProjectId(response.project_id);
      setTeamResults(response.team_results);

      // Move to success screen
      setStep(STEP_TITLES.length);

      // FIX: call onCreated (was onProjectCreated) to trigger list refresh in parent
      if (onCreated) {
        onCreated(response.project_id);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to create project. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Trigger button */}
      <button
        onClick={handleOpenModal}
        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
      >
        <Plus size={18} />
        New Project
      </button>

      {/* Modal overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {step === STEP_TITLES.length
                    ? "Project Created!"
                    : STEP_TITLES[step]}
                </h2>
                {step < STEP_TITLES.length && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Step {step + 1} of {STEP_TITLES.length}
                  </p>
                )}
              </div>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Progress bar */}
            {step < STEP_TITLES.length && (
              <div className="h-1 bg-gray-200 dark:bg-gray-700">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{
                    width: `${((step + 1) / STEP_TITLES.length) * 100}%`,
                  }}
                />
              </div>
            )}

            {/* Body */}
            <div className="p-6 space-y-6">
              {error && (
                <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-3 rounded-lg text-sm">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  {error}
                </div>
              )}

              {/* ── STEP 0: General Project Information ── */}
              {step === 0 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Project Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => updateFormData("name", e.target.value)}
                      placeholder="e.g. Tower Block A – Phase 2"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        updateFormData("description", e.target.value)
                      }
                      placeholder="Brief project description…"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) =>
                          updateFormData("location", e.target.value)
                        }
                        placeholder="City, Country"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Budget (DZD)
                      </label>
                      <input
                        type="number"
                        value={formData.budget}
                        onChange={(e) =>
                          updateFormData("budget", e.target.value)
                        }
                        placeholder="0"
                        min="0"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Start Date
                      </label>
                      <input
                        type="date"
                        value={formData.startDate}
                        onChange={(e) =>
                          updateFormData("startDate", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        End Date
                      </label>
                      <input
                        type="date"
                        value={formData.endDate}
                        onChange={(e) =>
                          updateFormData("endDate", e.target.value)
                        }
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Working Days
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        "Monday",
                        "Tuesday",
                        "Wednesday",
                        "Thursday",
                        "Friday",
                        "Saturday",
                        "Sunday",
                      ].map((day) => (
                        <button
                          key={day}
                          onClick={() => {
                            setFormData((prev) => ({
                              ...prev,
                              workingDays: prev.workingDays.includes(day)
                                ? prev.workingDays.filter((d) => d !== day)
                                : [...prev.workingDays, day],
                            }));
                          }}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all border-2 ${
                            formData.workingDays.includes(day)
                              ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                              : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-gray-300"
                          }`}
                        >
                          {day.slice(0, 3)}
                        </button>
                      ))}
                    </div>
                    {formData.workingDays.length > 0 && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        Selected: {formData.workingDays.join(", ")}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 1: Primary Stakeholders ── */}
              {step === 1 && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Select teams to invite to this project. Team chefs will
                    receive notifications.
                  </p>

                  {teamsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2
                        className="animate-spin text-blue-500"
                        size={24}
                      />
                    </div>
                  ) : availableTeams.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <Users size={40} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm">You don't have any teams yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {availableTeams.map((team) => {
                        // FIX: team.username may be undefined per TeamOut type — guard with fallback
                        const username = team.username ?? "";
                        const isSelected =
                          formData.selectedTeamUsernames.includes(username);
                        return (
                          <button
                            key={team.id}
                            onClick={() => username && toggleTeam(username)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left ${
                              isSelected
                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                                isSelected
                                  ? "border-blue-500 bg-blue-500"
                                  : "border-gray-400"
                              }`}
                            >
                              {isSelected && (
                                <svg
                                  viewBox="0 0 10 8"
                                  className="w-3 h-3 text-white fill-current"
                                >
                                  <path
                                    d="M1 4l3 3 5-6"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    fill="none"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-gray-900 dark:text-white text-sm">
                                {team.name}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {username ? `@${username}` : "no username"}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {formData.selectedTeamUsernames.length > 0 && (
                    <p className="text-sm text-blue-600 dark:text-blue-400 font-medium">
                      {formData.selectedTeamUsernames.length} team
                      {formData.selectedTeamUsernames.length > 1 ? "s" : ""}{" "}
                      selected
                    </p>
                  )}
                </div>
              )}

              {/* ── STEP 2: Technical Specifications ── */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Technical Description
                    </label>
                    <textarea
                      value={formData.technicalDescription}
                      onChange={(e) =>
                        updateFormData("technicalDescription", e.target.value)
                      }
                      placeholder="Describe the technical aspects of your project…"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Technical Requirements
                    </label>
                    <textarea
                      value={formData.technicalRequirements}
                      onChange={(e) =>
                        updateFormData("technicalRequirements", e.target.value)
                      }
                      placeholder="List any specific technical requirements…"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Estimated Duration (days)
                    </label>
                    <input
                      type="number"
                      value={formData.estimatedDuration}
                      onChange={(e) =>
                        updateFormData("estimatedDuration", e.target.value)
                      }
                      placeholder="e.g. 180"
                      min="0"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* ── STEP 3: Building Structure ── */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Building Name
                    </label>
                    <input
                      type="text"
                      value={formData.buildingName}
                      onChange={(e) =>
                        updateFormData("buildingName", e.target.value)
                      }
                      placeholder="e.g. Residential Complex A"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Number of Floors
                      </label>
                      <input
                        type="number"
                        value={formData.numberOfFloors}
                        onChange={(e) =>
                          updateFormData("numberOfFloors", e.target.value)
                        }
                        placeholder="e.g. 5"
                        min="0"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Total Area (m²)
                      </label>
                      <input
                        type="number"
                        value={formData.totalArea}
                        onChange={(e) =>
                          updateFormData("totalArea", e.target.value)
                        }
                        placeholder="e.g. 5000"
                        min="0"
                        step="0.01"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Building Type
                    </label>
                    <select
                      value={formData.buildingType}
                      onChange={(e) =>
                        updateFormData("buildingType", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select building type…</option>
                      <option value="residential">Residential</option>
                      <option value="commercial">Commercial</option>
                      <option value="industrial">Industrial</option>
                      <option value="mixed">Mixed-Use</option>
                      <option value="institutional">Institutional</option>
                    </select>
                  </div>
                </div>
              )}

              {/* ── STEP 4: Project Documents ── */}
              {step === 4 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Upload Project Documents
                    </label>
                    <div
                      className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-blue-500 transition-colors cursor-pointer"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const files = Array.from(e.dataTransfer.files);
                        updateFormData("documents", [
                          ...formData.documents,
                          ...files,
                        ]);
                      }}
                    >
                      <input
                        type="file"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          updateFormData("documents", [
                            ...formData.documents,
                            ...files,
                          ]);
                        }}
                        className="hidden"
                        id="file-input"
                      />
                      <label htmlFor="file-input" className="cursor-pointer">
                        <FileText className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Drag and drop files here, or click to select
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          PDF, DOC, XLS, JPG, PNG supported
                        </p>
                      </label>
                    </div>

                    {formData.documents.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Uploaded files:
                        </p>
                        {formData.documents.map((file, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-lg"
                          >
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              {file.name}
                            </span>
                            <button
                              onClick={() => {
                                updateFormData(
                                  "documents",
                                  formData.documents.filter(
                                    (_, i) => i !== idx,
                                  ),
                                );
                              }}
                              className="text-red-600 hover:text-red-700 text-sm"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 5: Project Résumé ── */}
              {step === 5 && (
                <div className="space-y-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-3 flex items-center gap-2">
                      <BookOpen size={18} />
                      Project Summary
                    </h3>
                    <div className="space-y-3 text-sm text-blue-800 dark:text-blue-200">
                      <div>
                        <span className="font-medium">Project Name:</span>
                        <p className="text-blue-700 dark:text-blue-300">
                          {formData.name}
                        </p>
                      </div>
                      {formData.description && (
                        <div>
                          <span className="font-medium">Description:</span>
                          <p className="text-blue-700 dark:text-blue-300">
                            {formData.description}
                          </p>
                        </div>
                      )}
                      {formData.location && (
                        <div>
                          <span className="font-medium">Location:</span>
                          <p className="text-blue-700 dark:text-blue-300">
                            {formData.location}
                          </p>
                        </div>
                      )}
                      {formData.budget && (
                        <div>
                          <span className="font-medium">Budget:</span>
                          <p className="text-blue-700 dark:text-blue-300">
                            {parseFloat(formData.budget).toLocaleString()} DZD
                          </p>
                        </div>
                      )}
                      {formData.startDate && (
                        <div>
                          <span className="font-medium">Duration:</span>
                          <p className="text-blue-700 dark:text-blue-300">
                            {new Date(formData.startDate).toLocaleDateString()}
                            {formData.endDate &&
                              ` to ${new Date(formData.endDate).toLocaleDateString()}`}
                          </p>
                        </div>
                      )}
                      {formData.selectedTeamUsernames.length > 0 && (
                        <div>
                          <span className="font-medium">Teams:</span>
                          <p className="text-blue-700 dark:text-blue-300">
                            {formData.selectedTeamUsernames.join(", ")}
                          </p>
                        </div>
                      )}
                      {formData.buildingName && (
                        <div>
                          <span className="font-medium">Building:</span>
                          <p className="text-blue-700 dark:text-blue-300">
                            {formData.buildingName}
                            {formData.numberOfFloors &&
                              ` (${formData.numberOfFloors} floors)`}
                            {formData.totalArea && `, ${formData.totalArea} m²`}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ── SUCCESS SCREEN ── */}
              {step === STEP_TITLES.length && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                    <CheckCircle2
                      className="text-green-500 flex-shrink-0"
                      size={24}
                    />
                    <div>
                      <div className="font-medium text-green-800 dark:text-green-300">
                        Project created successfully!
                      </div>
                      <div className="text-sm text-green-700 dark:text-green-400">
                        "{formData.name}" is now ready.
                      </div>
                    </div>
                  </div>

                  {teamResults.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                        Team Invitations
                      </h3>
                      <div className="space-y-2">
                        {teamResults.map((result, i) => (
                          <div
                            key={i}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm ${
                              result.status === "not_found"
                                ? "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400"
                                : "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400"
                            }`}
                          >
                            {result.status === "not_found" ? (
                              <AlertCircle
                                size={16}
                                className="flex-shrink-0"
                              />
                            ) : (
                              <CheckCircle2
                                size={16}
                                className="flex-shrink-0"
                              />
                            )}
                            <span>
                              <span className="font-medium">
                                @{result.username}
                              </span>
                              {" — "}
                              {result.status === "not_found"
                                ? "Team not found"
                                : result.status === "already_accepted"
                                  ? "Already a member"
                                  : "Invitation sent"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 flex items-center justify-between p-6 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
              {step === STEP_TITLES.length ? (
                <div /> /* spacer */
              ) : step === 0 ? (
                <button
                  onClick={handleClose}
                  className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              ) : (
                <button
                  onClick={handlePrevStep}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  <ChevronLeft size={16} />
                  Back
                </button>
              )}

              {step < STEP_TITLES.length - 1 && (
                <button
                  onClick={handleNextStep}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              )}

              {step === STEP_TITLES.length - 1 && (
                <button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      Creating…
                    </>
                  ) : (
                    "Create Project"
                  )}
                </button>
              )}

              {step === STEP_TITLES.length && (
                <button
                  onClick={handleClose}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}