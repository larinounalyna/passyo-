"use client";

import { useMemo, useState } from "react";
import { addDays, subDays } from "date-fns";
import { EventCalendar } from "../../../calendar/event-calendar/components/event-calendar/event-calendar";
import type { CalendarEvent, EventColor } from "../../../calendar/event-calendar/components/event-calendar/types";
import "./schedule.css";
import "../../../calendar/page.css";

// ── MOCK CALENDAR EVENTS ────────────────────────────────────────────────────
const today = new Date();
today.setHours(0, 0, 0, 0);

const MOCK_EVENTS: CalendarEvent[] = [
  {
    id: "1",
    title: "Column Concrete Pouring — Level 4 Sector B",
    description: "Pump truck active. 4/12 columns completed. Full crew required.",
    start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 7, 0),
    end:   new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2, 16, 0),
    color: "sky" as EventColor,
    location: "Level 4 – Sector B",
  },
  {
    id: "2",
    title: "Electrical Conduit Installation — Floor 3",
    description: "Main distribution panel wiring. 60% complete.",
    start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 8, 0),
    end:   new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2, 17, 0),
    color: "sky" as EventColor,
    location: "Floor 3 – Zone A",
  },
  {
    id: "3",
    title: "Grade 80 Rebar Delivery",
    description: "5 tons scheduled for West Gate. Coordinate with site security.",
    start: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 6, 0),
    end:   new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 10, 0),
    color: "amber" as EventColor,
    location: "West Gate – Zone A",
  },
  {
    id: "4",
    title: "Safety Inspection — Zone C",
    description: "Monthly PPE audit and scaffold check before concrete pour resumes.",
    start: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 9, 0),
    end:   new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 17, 0),
    color: "amber" as EventColor,
    location: "Zone C",
  },
  {
    id: "5",
    title: "Formwork Stripping — Block A Floor 2",
    description: "Curing period complete. Awaiting structural engineer sign-off.",
    start: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 10, 0),
    end:   new Date(today.getFullYear(), today.getMonth(), today.getDate(), 18, 0),
    color: "amber" as EventColor,
    location: "Block A – Floor 2",
  },
  {
    id: "6",
    title: "Foundation Waterproofing — North Wing",
    description: "Bituminous membrane applied on both layers. Completed ahead of schedule.",
    start: subDays(today, 4),
    end:   subDays(today, 2),
    color: "emerald" as EventColor,
    location: "North Wing",
  },
  {
    id: "7",
    title: "Plumbing Rough-In — Level 1",
    description: "All soil and waste pipes installed and pressure-tested.",
    start: subDays(today, 5),
    end:   subDays(today, 3),
    color: "emerald" as EventColor,
    location: "Level 1",
  },
  {
    id: "8",
    title: "Site Clearing — Zone A",
    description: "Removal of debris after formwork stripping. Zone A now clear.",
    start: subDays(today, 6),
    end:   subDays(today, 5),
    color: "emerald" as EventColor,
    location: "Zone A",
  },
  {
    id: "9",
    title: "Masonry — Block B Internal Walls",
    description: "Brick laying for internal dividers Floors 3–5. Team Masonry active.",
    start: addDays(today, 3),
    end:   addDays(today, 8),
    color: "violet" as EventColor,
    location: "Block B – Floors 3-5",
  },
  {
    id: "10",
    title: "HVAC Ductwork Rough-In — Floors 4–6",
    description: "Main trunk lines and branch ducts. Coordination required with electrical.",
    start: addDays(today, 5),
    end:   addDays(today, 10),
    color: "violet" as EventColor,
    location: "Floors 4-6",
  },
];

export default function ScheduleModule() {
  const [events, setEvents] = useState<CalendarEvent[]>(MOCK_EVENTS);

  const handleEventAdd = (event: CalendarEvent) => {
    setEvents((prev) => [...prev, { ...event, id: `new-${Date.now()}` }]);
  };

  const handleEventUpdate = (updatedEvent: CalendarEvent) => {
    setEvents((prev) => prev.map((e) => (e.id === updatedEvent.id ? updatedEvent : e)));
  };

  const handleEventDelete = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
  };

  return (
    <section className="calendar-surface flex-1 min-h-0 mt-4" aria-label="Task calendar">
      <div className="calendar-grid-shell relative">
        <div className="flex flex-col p-2 sm:p-3 md:p-4 h-full flex-1 min-h-0">
          <EventCalendar
            events={events}
            onEventAdd={handleEventAdd}
            onEventUpdate={handleEventUpdate}
            onEventDelete={handleEventDelete}
          />
        </div>
      </div>
    </section>
  );
}
