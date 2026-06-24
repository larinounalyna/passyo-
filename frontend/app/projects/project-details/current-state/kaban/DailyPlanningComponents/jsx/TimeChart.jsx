import React, { useState, useMemo } from "react";
import "../css/TimeChart.css";

// ── MOCK TASKS for the Gantt timeline ──────────────────────────────────────
const today = new Date();
today.setHours(0, 0, 0, 0);

const d = (offsetDays, hours = 0) => {
  const dt = new Date(today.getTime() + offsetDays * 86400000);
  dt.setHours(hours);
  return dt.toISOString();
};

const MOCK_TASKS = [
  { id: 103, title: "Column Concrete Pouring", category: "Structural",  status_id: 2, start_date: d(0, 7),  end_date: d(1, 16) },
  { id: 104, title: "Electrical Conduit Install", category: "Electrical", status_id: 2, start_date: d(0, 8),  end_date: d(1, 12) },
  { id: 101, title: "Rebar Delivery",           category: "Structural",  status_id: 1, start_date: d(1, 6),  end_date: d(1, 10) },
  { id: 102, title: "Safety Inspection",        category: "Site Work",   status_id: 1, start_date: d(1, 9),  end_date: d(1, 17) },
  { id: 105, title: "Formwork Stripping",       category: "Structural",  status_id: 3, start_date: d(0, 10), end_date: d(0, 18) },
  { id: 107, title: "Plumbing Rough-In",        category: "Plumbing",    status_id: 4, start_date: d(-1, 7), end_date: d(0, 14) },
];

export default function TimeChart() {
  const [timeWindow, setTimeWindow] = useState("48h");

  const getTimeSlots = useMemo(() => {
    const format = (d) =>
      d.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase();
    switch (timeWindow) {
      case "48h":
        return [
          { label: `TODAY (${format(today)})`,     hours: 24, start: today.getTime() },
          { label: `TOMORROW (${format(new Date(today.getTime() + 86400000))})`, hours: 24, start: today.getTime() + 86400000 },
        ];
      case "week":
        return Array.from({ length: 7 }).map((_, i) => {
          const d2 = new Date(today.getTime() + i * 86400000);
          const dayName = d2.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
          return { label: `${dayName} (${format(d2)})`, hours: 24, start: d2.getTime() };
        });
      default:
        return [];
    }
  }, [timeWindow]);

  const timelineStart = getTimeSlots[0]?.start || Date.now();
  const timelineDuration = getTimeSlots.length * 24 * 60 * 60 * 1000;

  const mappedRows = useMemo(() => {
    const rows = {};
    MOCK_TASKS.forEach((task) => {
      const start = new Date(task.start_date).getTime();
      const end   = new Date(task.end_date).getTime();
      const left  = ((start - timelineStart) / timelineDuration) * 100;
      const width = ((end - start) / timelineDuration) * 100;
      if (left + width < 0 || left > 100) return;
      const rowName = task.category || "General";
      if (!rows[rowName]) rows[rowName] = [];
      rows[rowName].push({
        title: task.title,
        category: rowName,
        color: task.status_id === 4 ? "#58b998" : task.status_id === 2 ? "#5d8be0" : "#eeaf53",
        start: Math.max(0, left),
        width: Math.min(100 - Math.max(0, left), width),
      });
    });
    return Object.entries(rows).sort().map(([name, tasks]) => ({ row: name, tasks }));
  }, [timelineStart, timelineDuration]);

  const slotWidth = timeWindow === "week" ? 160 : 260;

  return (
    <div className="time-chart-container">
      <div className="time-chart-header">
        <div className="chart-controls">
          <div className="time-window-selector">
            <button className={`time-btn ${timeWindow === "48h" ? "active" : ""}`} onClick={() => setTimeWindow("48h")}>48h</button>
            <button className={`time-btn ${timeWindow === "week" ? "active" : ""}`} onClick={() => setTimeWindow("week")}>Week</button>
          </div>
        </div>
      </div>

      <div className="gantt-chart">
        <div className="gantt-sidebar">
          <div className="sidebar-header">CATEGORY</div>
          {mappedRows.map((item, idx) => (
            <div key={idx} className="sidebar-row">{item.row}</div>
          ))}
        </div>

        <div className="gantt-timeline-wrapper">
          <div className="gantt-timeline" style={{ minWidth: `${getTimeSlots.length * slotWidth}px`, ["--slot-width"]: `${slotWidth}px` }}>
            <div className="timeline-header">
              {getTimeSlots.map((slot, idx) => (
                <div key={idx} className="timeline-day">{slot.label}</div>
              ))}
            </div>
            <div className="gantt-rows">
              {mappedRows.map((item, idx) => (
                <div key={idx} className="gantt-row">
                  <div className="gantt-track">
                    {item.tasks.map((task, taskIdx) => (
                      <div key={taskIdx} className="gantt-task" style={{ left: `${task.start}%`, width: `${task.width}%`, backgroundColor: task.color }}>
                        <span className="task-label">
                          <span className="font-bold opacity-75 mr-1">{task.category}:</span>
                          {task.title}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
