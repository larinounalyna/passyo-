"use client";
import React, { useState } from "react";
import HeadingSection from "./DailyPlanningComponents/jsx/HeadingSection";
import TimeChart from "./DailyPlanningComponents/jsx/TimeChart";
import ToDoCards from "./DailyPlanningComponents/jsx/ToDocards";
import DoneTaskCard from "./DailyPlanningComponents/jsx/DoneCards";
import InProgressCard from "./DailyPlanningComponents/jsx/InProgressCards";
import "./DailyPlanning.css";
import PageSection from "@/components/page_section/page_section";
import { X, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

interface Task {
  id: number;
  title: string;
  description?: string;
  status_id: number;
  category?: string;
  assigned_to?: number;
  start_date?: string;
  end_date?: string;
}

// ── MOCK TASKS ──────────────────────────────────────────────────────────────
const MOCK_TASKS: Task[] = [
  // New (status 1)
  { id: 101, title: "Grade 80 Rebar Delivery", description: "5 tons scheduled for West Gate. Coordinate with site security for unloading.", status_id: 1, category: "Structural", start_date: "2026-06-23", end_date: "2026-06-23" },
  { id: 102, title: "Site Safety Inspection — Zone C", description: "Monthly PPE audit and scaffold check before concrete pour resumes.", status_id: 1, category: "Site Work", start_date: "2026-06-23", end_date: "2026-06-23" },
  // In Progress (status 2)
  { id: 103, title: "Column Concrete Pouring — Level 4", description: "Sector B, 4/12 columns completed. Pump truck active.", status_id: 2, category: "Structural", start_date: "2026-06-22", end_date: "2026-06-24" },
  { id: 104, title: "Electrical Conduit Installation — Floor 3", description: "Main distribution panel wiring; 60% complete.", status_id: 2, category: "Electrical", start_date: "2026-06-21", end_date: "2026-06-24" },
  // Review (status 3)
  { id: 105, title: "Formwork Stripping — Block A Floor 2", description: "Curing period complete. Awaiting structural engineer sign-off before stripping.", status_id: 3, category: "Structural", start_date: "2026-06-20", end_date: "2026-06-23" },
  // Done (status 4)
  { id: 106, title: "Site Clearing — Zone A", description: "Removal of debris after formwork stripping. Zone A now clear.", status_id: 4, category: "Site Work", start_date: "2026-06-19", end_date: "2026-06-20" },
  { id: 107, title: "Plumbing Rough-In — Level 1", description: "All soil and waste pipes installed and pressure-tested.", status_id: 4, category: "Plumbing", start_date: "2026-06-18", end_date: "2026-06-20" },
  { id: 108, title: "Foundation Waterproofing — North Wing", description: "Bituminous membrane applied on both layers, completed ahead of schedule.", status_id: 4, category: "Structural", start_date: "2026-06-17", end_date: "2026-06-19" },
];

export default function DailyPlanning() {
  const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskStatus, setTaskStatus] = useState<number | null>(null);
  const [taskData, setTaskData] = useState({ title: "", description: "", category: "General" });

  const handleOpenModal = (statusId: number) => {
    setTaskStatus(statusId);
    setShowTaskModal(true);
  };

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newTask: Task = {
      id: Date.now(),
      title: taskData.title,
      description: taskData.description,
      status_id: taskStatus!,
      category: taskData.category,
      start_date: new Date().toISOString().split("T")[0],
      end_date: new Date().toISOString().split("T")[0],
    };
    setTasks((prev) => [...prev, newTask]);
    toast.success("Task added!");
    setShowTaskModal(false);
    setTaskData({ title: "", description: "", category: "General" });
  };

  const handleMoveTask = (taskId: number, currentStatus: number) => {
    if (currentStatus >= 4) return;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status_id: currentStatus + 1 } : t))
    );
    toast.success("Task moved!");
  };

  const tasksByStatus = (statusId: number) => tasks.filter((t) => t.status_id === statusId);

  return (
    <div className="daily-planning-page">
      <HeadingSection />
      <TimeChart />

      <div className="board-heading">
        <PageSection sectionName="Project Tasks" />
      </div>

      <div className="kanban-board">
        {/* New */}
        <div className="kanban-column">
          <div className="column-header">
            <h3>New</h3>
            <span className="count">{tasksByStatus(1).length}</span>
          </div>
          <div className="column-content">
            {tasksByStatus(1).map((task) => (
              <ToDoCards
                key={task.id}
                wo={`#T-${task.id}`}
                title={task.title}
                description={task.description}
                badge="NEW"
                onMove={() => handleMoveTask(task.id, 1)}
                moveLabel="Start Work"
              />
            ))}
            <div className="add-task-row">
              <button type="button" className="add-task-btn" onClick={() => handleOpenModal(1)}>
                + Add Task
              </button>
            </div>
          </div>
        </div>

        {/* In Progress */}
        <div className="kanban-column">
          <div className="column-header">
            <h3>In progress</h3>
            <span className="count">{tasksByStatus(2).length}</span>
          </div>
          <div className="column-content">
            {tasksByStatus(2).map((task) => (
              <InProgressCard
                key={task.id}
                wo={`#T-${task.id}`}
                title={task.title}
                description={task.description}
                onMove={() => handleMoveTask(task.id, 2)}
                moveLabel="Send to Review"
              />
            ))}
          </div>
        </div>

        {/* Review */}
        <div className="kanban-column">
          <div className="column-header">
            <h3>Review</h3>
            <span className="count">{tasksByStatus(3).length}</span>
          </div>
          <div className="column-content">
            {tasksByStatus(3).map((task) => (
              <ToDoCards
                key={task.id}
                wo={`#T-${task.id}`}
                title={task.title}
                description={task.description}
                badge="REVIEW"
                onMove={() => handleMoveTask(task.id, 3)}
                moveLabel="Approve"
              />
            ))}
          </div>
        </div>

        {/* Done */}
        <div className="kanban-column">
          <div className="column-header">
            <h3>Done</h3>
            <span className="count">{tasksByStatus(4).length}</span>
          </div>
          <div className="column-content">
            {tasksByStatus(4).map((task) => (
              <DoneTaskCard
                key={task.id}
                wo={`#T-${task.id}`}
                title={task.title}
                subtitle={task.description}
                status="COMPLETED"
              />
            ))}
          </div>
        </div>
      </div>

      {showTaskModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-[500px] max-w-[90vw] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">Add New Task</h2>
              <button onClick={() => setShowTaskModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleTaskSubmit} className="p-6 flex flex-col gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
                <input type="text" required placeholder="e.g., Pour Concrete on L4" className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all" value={taskData.title} onChange={(e) => setTaskData({ ...taskData, title: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all appearance-none cursor-pointer" value={taskData.category} onChange={(e) => setTaskData({ ...taskData, category: e.target.value })}>
                  <option value="General">General</option>
                  <option value="Structural">Structural</option>
                  <option value="Electrical">Electrical</option>
                  <option value="Plumbing">Plumbing</option>
                  <option value="HVAC">HVAC</option>
                  <option value="Finishing">Finishing</option>
                  <option value="Site Work">Site Work</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                <textarea rows={2} placeholder="Additional details..." className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none" value={taskData.description} onChange={(e) => setTaskData({ ...taskData, description: e.target.value })}></textarea>
              </div>
              <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setShowTaskModal(false)} className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 focus:ring-4 focus:ring-blue-100 transition-all shadow-sm">Save Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
