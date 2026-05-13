import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader, Card, EmptyState } from "@/components/ui-kit";
import { format, addDays, subDays, startOfWeek, isSameDay, parseISO, isToday, isPast } from "date-fns";
import { ChevronLeft, ChevronRight, Plus, Trash2, X, Check, Clock, CalendarDays, Circle, AlertCircle, Minus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/planner")({ component: PlannerPage });

type Event = {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  completed: boolean;
  category?: string;
  priority?: string;
};

const CATEGORIES = [
  { key: "personal", label: "Personal", color: "bg-primary/10 text-primary border-primary/20" },
  { key: "work", label: "Work", color: "bg-warning/10 text-warning border-warning/20" },
  { key: "health", label: "Health", color: "bg-success/10 text-success border-success/20" },
  { key: "study", label: "Study", color: "bg-chart-2/10 text-chart-2 border-chart-2/20" },
  { key: "social", label: "Social", color: "bg-chart-4/10 text-chart-4 border-chart-4/20" },
  { key: "other", label: "Other", color: "bg-secondary text-muted-foreground border-border" },
];

const PRIORITIES = [
  { key: "high", label: "High", icon: AlertCircle, color: "text-destructive" },
  { key: "medium", label: "Medium", icon: Minus, color: "text-warning" },
  { key: "low", label: "Low", icon: Circle, color: "text-muted-foreground" },
];

const catFor = (key?: string) => CATEGORIES.find(c => c.key === key) ?? CATEGORIES[0];
const prioFor = (key?: string) => PRIORITIES.find(p => p.key === key) ?? PRIORITIES[1];

function PlannerPage() {
  const { user } = useAuth();
  const [selected, setSelected] = useState(new Date());
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [events, setEvents] = useState<Event[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("planner_events").select("*").eq("user_id", user.id)
      .gte("event_date", format(subDays(new Date(), 30), "yyyy-MM-dd"))
      .lte("event_date", format(addDays(new Date(), 60), "yyyy-MM-dd"))
      .order("event_time")
      .then(({ data }) => setEvents((data ?? []) as Event[]));
  }, [user]);

  const weekDays = useMemo(() => Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i)), [weekStart]);

  const dayEvents = events
    .filter(e => isSameDay(parseISO(e.event_date + "T00:00:00"), selected))
    .sort((a, b) => (a.event_time ?? "99:99").localeCompare(b.event_time ?? "99:99"));

  const completedCount = dayEvents.filter(e => e.completed).length;
  const progress = dayEvents.length > 0 ? (completedCount / dayEvents.length) * 100 : 0;

  const remove = async (id: string) => {
    setEvents(arr => arr.filter(x => x.id !== id));
    await supabase.from("planner_events").delete().eq("id", id);
  };

  const toggle = async (e: Event) => {
    setEvents(arr => arr.map(x => x.id === e.id ? { ...x, completed: !x.completed } : x));
    await supabase.from("planner_events").update({ completed: !e.completed }).eq("id", e.id);
  };

  const fmtSlot = (t: string | null) => t ? format(new Date(`2000-01-01T${t}`), "h:mm a") : null;

  // Group events by time: timed vs all-day
  const timed = dayEvents.filter(e => e.event_time);
  const allDay = dayEvents.filter(e => !e.event_time);

  return (
    <div>
      <PageHeader title="Planner" subtitle={format(selected, "EEEE, MMMM d")}
        action={
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-1.5 rounded-xl bg-gradient-primary px-3 py-2 text-sm font-semibold text-primary-foreground shadow-elegant">
            <Plus className="h-4 w-4" /> Add Event
          </button>
        } />

      {/* Week strip */}
      <Card className="p-3">
        <div className="mb-2 flex items-center justify-between">
          <button onClick={() => setWeekStart(subDays(weekStart, 7))} className="rounded-lg p-1.5 hover:bg-accent"><ChevronLeft className="h-4 w-4" /></button>
          <div className="text-sm font-semibold">{format(weekStart, "MMMM yyyy")}</div>
          <button onClick={() => setWeekStart(addDays(weekStart, 7))} className="rounded-lg p-1.5 hover:bg-accent"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map(d => {
            const isSel = isSameDay(d, selected);
            const isTod = isToday(d);
            const count = events.filter(e => isSameDay(parseISO(e.event_date + "T00:00:00"), d)).length;
            const done = events.filter(e => isSameDay(parseISO(e.event_date + "T00:00:00"), d) && e.completed).length;
            return (
              <button key={d.toISOString()} onClick={() => setSelected(d)}
                className={`flex flex-col items-center rounded-2xl py-2 px-1 text-xs transition ${
                  isSel
                    ? "bg-gradient-primary text-primary-foreground shadow-elegant"
                    : isTod
                    ? "border border-primary/40 bg-primary/5"
                    : "hover:bg-accent"
                }`}>
                <span className={`text-[10px] uppercase font-medium ${isSel ? "opacity-80" : "text-muted-foreground"}`}>{format(d, "EEE")}</span>
                <span className="mt-0.5 text-base font-bold">{format(d, "d")}</span>
                {count > 0 && (
                  <div className="mt-1 flex gap-0.5">
                    {Array.from({ length: Math.min(count, 3) }).map((_, i) => (
                      <span key={i} className={`h-1 w-1 rounded-full ${i < done ? (isSel ? "bg-white/60" : "bg-success") : (isSel ? "bg-white/30" : "bg-primary")}`} />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Progress bar for day */}
      {dayEvents.length > 0 && (
        <Card className="mt-3 py-3">
          <div className="flex items-center justify-between mb-1.5 text-xs">
            <span className="font-medium text-muted-foreground">{completedCount} of {dayEvents.length} done</span>
            <span className="font-semibold text-primary">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
            <div className="h-full rounded-full bg-gradient-primary transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </Card>
      )}

      {/* All-day events */}
      {allDay.length > 0 && (
        <Card className="mt-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5" /> All day
          </div>
          <div className="space-y-2">
            {allDay.map(e => <EventRow key={e.id} event={e} onToggle={toggle} onDelete={remove} />)}
          </div>
        </Card>
      )}

      {/* Timed events */}
      <Card className="mt-3">
        {timed.length > 0 && (
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> Scheduled
          </div>
        )}
        <div className="space-y-2">
          {timed.length === 0 && allDay.length === 0 && (
            <EmptyState title="Nothing scheduled" hint="Tap Add Event to plan your day" />
          )}
          {timed.map(e => <EventRow key={e.id} event={e} onToggle={toggle} onDelete={remove} showTime />)}
        </div>
        <button onClick={() => setShowAdd(true)} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed py-2.5 text-sm font-semibold text-primary hover:bg-accent transition">
          <Plus className="h-4 w-4" /> Add Event
        </button>
      </Card>

      {showAdd && (
        <AddModal
          date={selected}
          onClose={() => setShowAdd(false)}
          onAdd={async (payload) => {
            if (!user) return;
            const tempId = "tmp-" + Date.now();
            const optimistic: Event = { id: tempId, completed: false, ...payload };
            setEvents(arr => [...arr, optimistic]);
            const { data, error } = await supabase.from("planner_events").insert({ user_id: user.id, ...payload }).select().single();
            if (error) { toast.error(error.message); setEvents(arr => arr.filter(x => x.id !== tempId)); }
            else setEvents(arr => arr.map(x => x.id === tempId ? data as Event : x));
            setShowAdd(false);
          }}
        />
      )}
    </div>
  );
}

function EventRow({ event, onToggle, onDelete, showTime }: { event: Event; onToggle: (e: Event) => void; onDelete: (id: string) => void; showTime?: boolean }) {
  const cat = catFor(event.category);
  const prio = prioFor(event.priority);
  const PrioIcon = prio.icon;
  const fmtSlot = (t: string | null) => t ? format(new Date(`2000-01-01T${t}`), "h:mm a") : null;

  return (
    <div className={`flex items-start gap-3 rounded-2xl border p-3 transition ${event.completed ? "opacity-60" : ""} bg-card`}>
      {/* Checkbox */}
      <button
        onClick={() => onToggle(event)}
        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition ${
          event.completed ? "border-primary bg-gradient-primary text-primary-foreground" : "border-border hover:border-primary"
        }`}>
        {event.completed && <Check className="h-3 w-3" />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`text-sm font-medium ${event.completed ? "line-through text-muted-foreground" : ""}`}>{event.title}</span>
          <PrioIcon className={`h-3.5 w-3.5 shrink-0 ${prio.color}`} />
        </div>
        {event.description && (
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{event.description}</p>
        )}
        <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${cat.color}`}>{cat.label}</span>
          {showTime && event.event_time && (
            <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
              <Clock className="h-3 w-3" />{fmtSlot(event.event_time)}
            </span>
          )}
        </div>
      </div>

      {/* Delete */}
      <button onClick={() => onDelete(event.id)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition shrink-0">
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function AddModal({ date, onClose, onAdd }: {
  date: Date;
  onClose: () => void;
  onAdd: (p: { title: string; description: string | null; event_date: string; event_time: string | null; category: string; priority: string }) => void;
}) {
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("personal");
  const [priority, setPriority] = useState("medium");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md rounded-t-3xl border bg-card p-5 shadow-glow sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">New Event · {format(date, "MMM d")}</h3>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-accent"><X className="h-4 w-4" /></button>
        </div>

        <div className="space-y-3">
          <input
            autoFocus
            placeholder="Event title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Time (optional)</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              >
                {PRIORITIES.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Category</label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map(c => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setCategory(c.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    category === c.key ? c.color + " ring-2 ring-primary/30" : "border-border bg-secondary text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            placeholder="Description (optional)"
            rows={2}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="w-full resize-none rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
          />
        </div>

        <button
          disabled={!title.trim()}
          onClick={() => onAdd({
            title: title.trim(),
            description: desc || null,
            event_date: format(date, "yyyy-MM-dd"),
            event_time: time || null,
            category,
            priority,
          })}
          className="mt-4 w-full rounded-xl bg-gradient-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-elegant disabled:opacity-50 transition">
          Add Event
        </button>
      </div>
    </div>
  );
}
