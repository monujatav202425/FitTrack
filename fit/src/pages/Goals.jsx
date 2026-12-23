import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, CircleDot, Flag, Plus, RefreshCw, Target, Trash2, TrendingUp, X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

const blankGoal = {
  title: "", category: "Workout", targetValue: "", currentValue: "0",
  unit: "sessions", startDate: new Date().toISOString().slice(0, 10),
  targetDate: "", notes: ""
};

const categories = ["Workout", "Weight", "Nutrition", "Activity", "Other"];
const units = {
  Workout: ["sessions", "minutes", "hours"],
  Weight: ["kg"],
  Nutrition: ["calories", "grams", "days"],
  Activity: ["steps", "minutes", "days"],
  Other: ["times", "points", "days"]
};

function dateOnly(value) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function daysLeft(value) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(value); target.setHours(0, 0, 0, 0);
  return Math.ceil((target - today) / 86400000);
}

function GoalCard({ goal, onProgress, onDelete }) {
  const [progress, setProgress] = useState(String(goal.currentValue ?? 0));
  const [saving, setSaving] = useState(false);
  const percent = Math.min(100, Math.max(0, (Number(goal.currentValue) / Number(goal.targetValue)) * 100 || 0));
  const remaining = daysLeft(goal.targetDate);
  const completed = Number(goal.currentValue) >= Number(goal.targetValue);
  const overdue = remaining < 0 && !completed;

  async function saveProgress() {
    const value = Number(progress);
    if (!Number.isFinite(value) || value < 0) {
      toast.error("Enter a valid progress value");
      return;
    }
    setSaving(true);
    await onProgress(goal._id, value);
    setSaving(false);
  }

  return (
    <article className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300"><Target size={21} /></span>
          <div className="min-w-0">
            <h3 className="break-words font-bold text-white">{goal.title}</h3>
            <span className="mt-1 inline-flex rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-400">{goal.category}</span>
          </div>
        </div>
        <button onClick={() => onDelete(goal._id)} aria-label={`Delete ${goal.title}`} className="rounded-lg p-2 text-slate-500 transition hover:bg-red-400/10 hover:text-red-300"><Trash2 size={17} /></button>
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">Current progress</p>
          <p className="mt-1 text-2xl font-black text-white">{Number(goal.currentValue).toLocaleString("en-IN")} <span className="text-sm font-medium text-slate-500">/ {Number(goal.targetValue).toLocaleString("en-IN")} {goal.unit}</span></p>
        </div>
        <p className="text-lg font-bold text-emerald-300">{Math.round(percent)}%</p>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full transition-all ${completed ? "bg-cyan-400" : "bg-emerald-400"}`} style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={`inline-flex items-center gap-1.5 ${completed ? "text-cyan-300" : overdue ? "text-rose-300" : "text-slate-400"}`}>
          {completed ? <CheckCircle2 size={14} /> : <CalendarDays size={14} />}
          {completed ? "Goal completed" : overdue ? "Deadline passed" : remaining === 0 ? "Due today" : `${remaining} days left`}
        </span>
        <span className="text-slate-500">Target: {new Date(`${dateOnly(goal.targetDate)}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
      </div>

      <div className="mt-5 border-t border-slate-800 pt-4">
        <label className="mb-2 block text-xs font-semibold text-slate-400">Update your progress</label>
        <div className="flex gap-2">
          <input className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950/60 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400" type="number" min="0" step="any" value={progress} onChange={(e) => setProgress(e.target.value)} />
          <button onClick={saveProgress} disabled={saving} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-50">{saving ? "Saving..." : "Update"}</button>
        </div>
      </div>
      {goal.notes && <p className="mt-3 text-xs leading-5 text-slate-500">{goal.notes}</p>}
    </article>
  );
}

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(blankGoal);

  async function loadGoals() {
    setLoading(true);
    try {
      const { data } = await api.get("/goals");
      setGoals(data.goals || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load goals");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadGoals(); }, []);

  const visibleGoals = useMemo(() => {
    if (filter === "All") return goals;
    if (filter === "Completed") return goals.filter((g) => Number(g.currentValue) >= Number(g.targetValue));
    if (filter === "In progress") return goals.filter((g) => Number(g.currentValue) < Number(g.targetValue) && daysLeft(g.targetDate) >= 0);
    if (filter === "Overdue") return goals.filter((g) => Number(g.currentValue) < Number(g.targetValue) && daysLeft(g.targetDate) < 0);
    return goals.filter((g) => g.category === filter);
  }, [goals, filter]);

  const completedCount = goals.filter((g) => Number(g.currentValue) >= Number(g.targetValue)).length;
  const averageProgress = goals.length
    ? Math.round(goals.reduce((sum, g) => sum + Math.min(100, (Number(g.currentValue) / Number(g.targetValue)) * 100 || 0), 0) / goals.length)
    : 0;

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value, ...(name === "category" ? { unit: units[value][0] } : {}) }));
  }

  async function createGoal(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.targetDate || Number(form.targetValue) <= 0 || Number(form.currentValue) < 0) {
      toast.error("Complete the required fields with valid values");
      return;
    }
    if (form.targetDate < form.startDate) {
      toast.error("Target date must be on or after the start date");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form, title: form.title.trim(), targetValue: Number(form.targetValue),
        currentValue: Number(form.currentValue), startDate: new Date(`${form.startDate}T12:00:00`),
        targetDate: new Date(`${form.targetDate}T12:00:00`)
      };
      const { data } = await api.post("/goals", payload);
      setGoals((current) => [data.goal, ...current]);
      setForm({ ...blankGoal, startDate: new Date().toISOString().slice(0, 10) });
      setShowForm(false);
      toast.success("Goal created successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not create goal");
    } finally {
      setSaving(false);
    }
  }

  async function updateProgress(id, currentValue) {
    try {
      const { data } = await api.put(`/goals/${id}`, { currentValue });
      setGoals((current) => current.map((goal) => goal._id === id ? data.goal : goal));
      toast.success("Progress updated");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update progress");
    }
  }

  async function deleteGoal(id) {
    if (!window.confirm("Delete this goal? This action cannot be undone.")) return;
    try {
      await api.delete(`/goals/${id}`);
      setGoals((current) => current.filter((goal) => goal._id !== id));
      toast.success("Goal deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete goal");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-400">Consistency creates progress</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white">Fitness Goals</h1>
          <p className="mt-2 text-sm text-slate-400">Set clear targets, update your progress and keep moving forward.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadGoals} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh</button>
          <button onClick={() => setShowForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-300"><Plus size={17} /> Add goal</button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><Flag size={17} className="text-emerald-300" /> Total goals</div><p className="mt-3 text-3xl font-black text-white">{goals.length}</p></div>
        <div className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><CheckCircle2 size={17} className="text-cyan-300" /> Completed goals</div><p className="mt-3 text-3xl font-black text-white">{completedCount}</p></div>
        <div className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5"><div className="flex items-center gap-2 text-sm text-slate-400"><TrendingUp size={17} className="text-violet-300" /> Average progress</div><p className="mt-3 text-3xl font-black text-white">{averageProgress}<span className="ml-1 text-base text-slate-500">%</span></p></div>
      </section>

      {showForm && (
        <section className="rounded-2xl border border-emerald-400/20 bg-[#111c2d] p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-white">Create a new goal</h2><p className="mt-1 text-xs text-slate-500">Choose a measurable target and deadline.</p></div><button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"><X size={18} /></button></div>
          <form onSubmit={createGoal} className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-2 sm:col-span-2"><span className="text-sm font-semibold text-slate-300">Goal title *</span><input className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400" name="title" value={form.title} onChange={change} maxLength={100} required placeholder="e.g. Complete 20 workouts this month" /></label>
            <label className="space-y-2"><span className="text-sm font-semibold text-slate-300">Category</span><select className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white" name="category" value={form.category} onChange={change}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="space-y-2"><span className="text-sm font-semibold text-slate-300">Unit</span><select className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white" name="unit" value={form.unit} onChange={change}>{(units[form.category] || units.Other).map((u) => <option key={u}>{u}</option>)}</select></label>
            <label className="space-y-2"><span className="text-sm font-semibold text-slate-300">Target value *</span><input className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400" name="targetValue" type="number" min="0.01" step="any" value={form.targetValue} onChange={change} required placeholder="e.g. 20" /></label>
            <label className="space-y-2"><span className="text-sm font-semibold text-slate-300">Current progress</span><input className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400" name="currentValue" type="number" min="0" step="any" value={form.currentValue} onChange={change} /></label>
            <label className="space-y-2"><span className="text-sm font-semibold text-slate-300">Start date</span><input className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white" name="startDate" type="date" value={form.startDate} onChange={change} /></label>
            <label className="space-y-2"><span className="text-sm font-semibold text-slate-300">Target date *</span><input className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white" name="targetDate" type="date" min={form.startDate} value={form.targetDate} onChange={change} required /></label>
            <label className="space-y-2 sm:col-span-2"><span className="text-sm font-semibold text-slate-300">Notes (optional)</span><textarea className="w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400" name="notes" rows={2} maxLength={500} value={form.notes} onChange={change} placeholder="Add a reminder or small plan..." /></label>
            <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300">Cancel</button><button disabled={saving} className="rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-50">{saving ? "Creating..." : "Create goal"}</button></div>
          </form>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {["All", "In progress", "Completed", "Overdue", ...categories].map((item) => (
          <button key={item} onClick={() => setFilter(item)} className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${filter === item ? "bg-emerald-400 text-slate-950" : "border border-slate-700 text-slate-400 hover:bg-slate-800"}`}>{item}</button>
        ))}
      </div>

      {loading ? <div className="grid min-h-40 place-items-center text-sm text-emerald-300">Loading your goals...</div> :
        visibleGoals.length ? <div className="grid gap-4 lg:grid-cols-2">{visibleGoals.map((goal) => <GoalCard key={goal._id} goal={goal} onProgress={updateProgress} onDelete={deleteGoal} />)}</div> :
        <div className="rounded-2xl border border-dashed border-slate-700 bg-[#111c2d]/60 px-6 py-14 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300"><CircleDot size={26} /></span>
          <h2 className="mt-4 text-lg font-bold text-white">{filter === "All" ? "No goals yet" : "No goals in this filter"}</h2>
          <p className="mt-2 text-sm text-slate-500">Create your first measurable fitness goal to start tracking progress.</p>
          {filter === "All" && <button onClick={() => setShowForm(true)} className="mt-5 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950">Create your first goal</button>}
        </div>
      }
    </div>
  );
}
