import React, { useMemo, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

const WEEKDAYS = [
  { label: "Lunes", value: 1 },
  { label: "Martes", value: 2 },
  { label: "Miércoles", value: 3 },
  { label: "Jueves", value: 4 },
  { label: "Viernes", value: 5 },
  { label: "Sábado", value: 6 },
  { label: "Domingo", value: 0 },
];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function getMondayOfWeek(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Dom ... 6=Sáb
  const diff = (day === 0 ? -6 : 1) - day; // mover a lunes
  d.setDate(d.getDate() + diff);
  return d;
}

function dateForWeekday(monday, weekdayValue) {
  const d = new Date(monday);
  const offset = weekdayValue === 0 ? 6 : weekdayValue - 1; // domingo = +6
  d.setDate(d.getDate() + offset);
  return d;
}

function buildDateTime(monday, weekdayValue, hhmm) {
  const [hh, mm] = hhmm.split(":").map(Number);
  const d = dateForWeekday(monday, weekdayValue);
  d.setHours(hh, mm, 0, 0);
  return d;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function computeConflicts(events) {
  const conflictIds = new Set();
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i];
      const b = events[j];

      const aDay = a.start.slice(0, 10);
      const bDay = b.start.slice(0, 10);
      if (aDay !== bDay) continue;

      const aStart = new Date(a.start);
      const aEnd = new Date(a.end);
      const bStart = new Date(b.start);
      const bEnd = new Date(b.end);

      if (overlaps(aStart, aEnd, bStart, bEnd)) {
        conflictIds.add(a.id);
        conflictIds.add(b.id);
      }
    }
  }
  return conflictIds;
}

export default function HorarioSimulator() {
  const monday = useMemo(() => getMondayOfWeek(new Date()), []);
  const weekStartISO = useMemo(() => {
    const d = new Date(monday);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }, [monday]);

  const [title, setTitle] = useState("Clase / Laboratorio");
  const [weekday, setWeekday] = useState(1);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("10:00");
  const [events, setEvents] = useState([]);

  const conflictIds = useMemo(() => computeConflicts(events), [events]);

  const calendarEvents = useMemo(() => {
    return events.map((e) => ({
      ...e,
      backgroundColor: conflictIds.has(e.id) ? "#ff4d4f" : "#3b82f6",
      borderColor: conflictIds.has(e.id) ? "#ff4d4f" : "#3b82f6",
    }));
  }, [events, conflictIds]);

  function addEvent() {
    if (!title.trim()) {
      alert("Poné un título. No leo mentes.");
      return;
    }

    const start = buildDateTime(monday, weekday, startTime);
    const end = buildDateTime(monday, weekday, endTime);

    if (!(start < end)) {
      alert("Fin debe ser después de inicio. El tiempo no perdona.");
      return;
    }

    const id = crypto?.randomUUID?.() ?? String(Date.now() + Math.random());

    setEvents((prev) => [
      ...prev,
      { id, title: title.trim(), start: start.toISOString(), end: end.toISOString() },
    ]);
  }

  function clearAll() {
    setEvents([]);
  }

  function handleEventClick(clickInfo) {
    const ok = confirm(`¿Eliminar "${clickInfo.event.title}"?`);
    if (!ok) return;
    const id = clickInfo.event.id;
    setEvents((prev) => prev.filter((e) => e.id !== id));
  }

  return (
  <div className="page-center">
    <div className="page-content">
      <h2 style={{ margin: "0 0 12px 0" }}>Horario Semanal</h2>

      {/* PANEL DE CONTROLES */}
      <div
        className="no-print ui-card"
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr 1fr 1fr auto auto auto",
          gap: 10,
          alignItems: "end",
          marginBottom: 12,
          padding: 12,
        }}
      >
        <div>
          <label className="ui-label" style={{ display: "block", fontSize: 12, marginBottom: 6 }}>
            Título
          </label>
          <input
            className="ui-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: IIM105 - Laboratorio"
          />
        </div>

        <div>
          <label className="ui-label" style={{ display: "block", fontSize: 12, marginBottom: 6 }}>
            Día
          </label>
          <select
            className="ui-select"
            value={weekday}
            onChange={(e) => setWeekday(Number(e.target.value))}
          >
            {WEEKDAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="ui-label" style={{ display: "block", fontSize: 12, marginBottom: 6 }}>
            Inicio
          </label>
          <input
            className="ui-input"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>

        <div>
          <label className="ui-label" style={{ display: "block", fontSize: 12, marginBottom: 6 }}>
            Fin
          </label>
          <input
            className="ui-input"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>

        <button onClick={addEvent} className="ui-button ui-button-primary">
          Agregar
        </button>

        <button onClick={clearAll} className="ui-button">
          Limpiar
        </button>

        <button
          onClick={() => window.print()}
          className="ui-button"
          title="Imprimir / Guardar como PDF"
        >
          Imprimir
        </button>

        <div style={{ gridColumn: "1 / -1", fontSize: 12, color: "#94a3b8" }}>
          Semana inicia en: <b style={{ color: "#e5e7eb" }}>{weekStartISO}</b>. Click en un evento para eliminarlo.
          Conflictos en rojo.
        </div>
      </div>

      {/* CALENDARIO */}
      <div className="print-area" style={{ border: "1px solid #334155", borderRadius: 12, overflow: "hidden" }}>
        <FullCalendar
          plugins={[timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          firstDay={1}
          allDaySlot={false}
          nowIndicator={true}
          height="auto"
          slotMinTime="06:00:00"
          slotMaxTime="22:00:00"
          slotDuration="00:30:00"
          events={calendarEvents}
          eventClick={handleEventClick}
          headerToolbar={{ left: "", center: "title", right: "" }}
          initialDate={monday}
          dayHeaderFormat={{ weekday: "long" }}
          eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: true }}
        />
      </div>
    </div>
  </div>
)    
};
