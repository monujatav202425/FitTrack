import { useEffect, useMemo, useState } from "react";
import {
  Plus, Trash2, Dumbbell, Clock3, Flame, CalendarDays, Search,
  Pencil, X, Check, Activity, Trophy, RotateCcw
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";

const makeExercise = () => ({ name: "", sets: 3, reps: 10, weightKg: 0 });
const blankForm = () => ({
  workoutName: "",
  exerciseType: "Strength",
  durationMinutes: 30,
  caloriesBurned: 0,
  workoutDate: new Date().toISOString().slice(0, 10),
  exercises: [makeExercise()]
});
const types = ["Strength", "Cardio", "Flexibility", "Sports", "Other"];

function StatCard({ icon: Icon, label, value, suffix, note }) {
  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <span className="rounded-xl bg-emerald-400/10 p-2 text-emerald-300"><Icon size={18} /></span>
      </div>
      <p className="mt-3 text-2xl font-bold text-white">{value} <span className="text-sm font-medium text-slate-500">{suffix}</span></p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

export default function Workouts() {
  const [form, setForm] = useState(blankForm);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/workouts");
      setItems(response.data.workouts || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load workouts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function updateExercise(index, key, value) {
    setForm(current => ({
      ...current,
      exercises: current.exercises.map((exercise, i) =>
        i === index ? { ...exercise, [key]: value } : exercise
      )
    }));
  }

  function addExercise() {
    setForm(current => ({ ...current, exercises: [...current.exercises, makeExercise()] }));
  }

  function removeExercise(index) {
    setForm(current => ({
      ...current,
      exercises: current.exercises.length === 1
        ? [makeExercise()]
        : current.exercises.filter((_, i) => i !== index)
    }));
  }

  function resetForm() {
    setForm(blankForm());
    setEditingId(null);
  }

  async function submit(event) {
    event.preventDefault();
    const validExercises = form.exercises
      .filter(exercise => exercise.name.trim())
      .map(exercise => ({
        name: exercise.name.trim(),
        sets: Number(exercise.sets) || 0,
        reps: Number(exercise.reps) || 0,
        weightKg: Number(exercise.weightKg) || 0
      }));

    if (!validExercises.length) {
      toast.error("Add at least one exercise with a name");
      return;
    }

    const payload = {
      ...form,
      durationMinutes: Number(form.durationMinutes),
      caloriesBurned: Number(form.caloriesBurned),
      workoutDate: new Date(`${form.workoutDate}T12:00:00`).toISOString(),
      exercises: validExercises
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/workouts/${editingId}`, payload);
        toast.success("Workout updated successfully");
      } else {
        await api.post("/workouts", payload);
        toast.success("Workout saved successfully");
      }
      resetForm();
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save workout");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(workout) {
    setEditingId(workout._id);
    setForm({
      workoutName: workout.workoutName || "",
      exerciseType: workout.exerciseType || "Strength",
      durationMinutes: workout.durationMinutes ?? 30,
      caloriesBurned: workout.caloriesBurned ?? 0,
      workoutDate: new Date(workout.workoutDate || workout.createdAt).toISOString().slice(0, 10),
      exercises: workout.exercises?.length
        ? workout.exercises.map(ex => ({
            name: ex.name || "", sets: ex.sets ?? 3,
            reps: ex.reps ?? 10, weightKg: ex.weightKg ?? 0
          }))
        : [makeExercise()]
    });
    document.getElementById("workout-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function removeWorkout(id) {
    if (!window.confirm("Delete this workout from your history?")) return;
    try {
      await api.delete(`/workouts/${id}`);
      setItems(current => current.filter(item => item._id !== id));
      if (editingId === id) resetForm();
      toast.success("Workout deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  }

  const filteredItems = useMemo(() => items.filter(item => {
    const matchesSearch = item.workoutName?.toLowerCase().includes(search.toLowerCase()) ||
      item.exercises?.some(ex => ex.name?.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && (filterType === "All" || item.exerciseType === filterType);
  }), [items, search, filterType]);

  const stats = useMemo(() => ({
    sessions: items.length,
    minutes: items.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0),
    calories: items.reduce((sum, item) => sum + (Number(item.caloriesBurned) || 0), 0)
  }), [items]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wider text-emerald-300">TRAINING</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Workout tracking</h1>
          <p className="mt-1 text-slate-400">Build consistency. Track every session. Measure your progress.</p>
        </div>
        <a href="#workout-form" className="btn inline-flex items-center justify-center gap-2 no-underline">
          <Plus size={18} /> Log workout
        </a>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard icon={Trophy} label="Total sessions" value={stats.sessions} suffix="workouts" note="All recorded sessions" />
        <StatCard icon={Clock3} label="Training time" value={stats.minutes} suffix="min" note="Total workout duration" />
        <StatCard icon={Flame} label="Calories burned" value={stats.calories.toLocaleString()} suffix="kcal" note="Estimated from your logs" />
      </section>

      <form id="workout-form" onSubmit={submit} className="panel scroll-mt-24 p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-emerald-400/10 p-2 text-emerald-300"><Dumbbell size={19} /></span>
              <h2 className="text-lg font-semibold text-white">{editingId ? "Edit workout" : "Add a workout"}</h2>
            </div>
            <p className="mt-2 text-sm text-slate-400">Enter your session details and exercises.</p>
          </div>
          {editingId && <button type="button" onClick={resetForm} className="btn-secondary inline-flex items-center gap-1"><X size={15}/> Cancel edit</button>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="field">Workout name
            <input required minLength="2" maxLength="80" value={form.workoutName}
              onChange={e => setForm({ ...form, workoutName: e.target.value })} placeholder="e.g. Push day" />
          </label>
          <label className="field">Workout type
            <select value={form.exerciseType} onChange={e => setForm({ ...form, exerciseType: e.target.value })}>
              {types.map(type => <option key={type}>{type}</option>)}
            </select>
          </label>
          <label className="field">Workout date
            <input type="date" required value={form.workoutDate} max={new Date().toISOString().slice(0, 10)}
              onChange={e => setForm({ ...form, workoutDate: e.target.value })} />
          </label>
          <label className="field">Duration (minutes)
            <input type="number" min="1" max="1440" required value={form.durationMinutes}
              onChange={e => setForm({ ...form, durationMinutes: e.target.value })} />
          </label>
          <label className="field">Calories burned (estimated)
            <input type="number" min="0" max="20000" value={form.caloriesBurned}
              onChange={e => setForm({ ...form, caloriesBurned: e.target.value })} />
          </label>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-white">Exercises</h3>
              <p className="text-xs text-slate-500">Add each exercise performed in this session.</p>
            </div>
            <button type="button" onClick={addExercise} className="btn-secondary inline-flex items-center gap-2 text-sm">
              <Plus size={16}/> Add exercise
            </button>
          </div>

          <div className="space-y-3">
            {form.exercises.map((exercise, index) => (
              <div key={index} className="rounded-xl border border-slate-700/80 bg-slate-900/50 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Exercise {index + 1}</span>
                  <button type="button" onClick={() => removeExercise(index)} className="text-slate-500 transition hover:text-red-300" aria-label={`Remove exercise ${index + 1}`}>
                    <Trash2 size={16}/>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <label className="field col-span-2 lg:col-span-1">Exercise name
                    <input value={exercise.name}
                      onChange={e => updateExercise(index, "name", e.target.value)} placeholder="Bench press" />
                  </label>
                  <label className="field">Sets
                    <input type="number" min="0" max="100" value={exercise.sets}
                      onChange={e => updateExercise(index, "sets", e.target.value)} />
                  </label>
                  <label className="field">Reps
                    <input type="number" min="0" max="1000" value={exercise.reps}
                      onChange={e => updateExercise(index, "reps", e.target.value)} />
                  </label>
                  <label className="field">Weight (kg)
                    <input type="number" min="0" max="1000" step="0.5" value={exercise.weightKg}
                      onChange={e => updateExercise(index, "weightKg", e.target.value)} />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60">
            <Check size={17}/> {saving ? "Saving..." : editingId ? "Update workout" : "Save workout"}
          </button>
          <button type="button" onClick={resetForm} className="btn-secondary inline-flex items-center gap-2">
            <RotateCcw size={16}/> Reset
          </button>
        </div>
      </form>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Workout history</h2>
            <p className="mt-1 text-sm text-slate-400">{filteredItems.length} session{filteredItems.length === 1 ? "" : "s"} shown</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(180px,1fr)_150px]">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/>
              <input aria-label="Search workouts" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search workout or exercise"/>
            </div>
            <select aria-label="Filter workout type" value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option>All</option>{types.map(type => <option key={type}>{type}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="panel p-10 text-center text-slate-400">Loading workout history...</div>
        ) : filteredItems.length === 0 ? (
          <div className="panel p-10 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300"><Activity size={22}/></div>
            <h3 className="font-semibold text-white">{items.length ? "No matching workouts" : "No workouts logged yet"}</h3>
            <p className="mt-1 text-sm text-slate-400">{items.length ? "Try changing your search or filter." : "Add your first session above to start building your training history."}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map(workout => (
              <article key={workout._id} className="panel p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-emerald-400/10 p-2 text-emerald-300"><Dumbbell size={18}/></span>
                      <h3 className="font-semibold text-white">{workout.workoutName}</h3>
                      <span className="rounded-full border border-slate-700 px-2.5 py-1 text-xs text-slate-300">{workout.exerciseType}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5"><CalendarDays size={14}/>{new Date(workout.workoutDate || workout.createdAt).toLocaleDateString()}</span>
                      <span className="inline-flex items-center gap-1.5"><Clock3 size={14}/>{workout.durationMinutes} min</span>
                      <span className="inline-flex items-center gap-1.5"><Flame size={14}/>{workout.caloriesBurned || 0} kcal</span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {(workout.exercises || []).map((exercise, index) => (
                        <span key={`${exercise.name}-${index}`} className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-300">
                          {exercise.name} <span className="text-slate-500">· {exercise.sets} × {exercise.reps}{Number(exercise.weightKg) > 0 ? ` · ${exercise.weightKg} kg` : ""}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2 self-end sm:self-start">
                    <button type="button" onClick={() => startEdit(workout)} className="btn-secondary inline-flex items-center gap-1.5 text-sm" aria-label="Edit workout"><Pencil size={15}/> Edit</button>
                    <button type="button" onClick={() => removeWorkout(workout._id)} className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-red-400/40 hover:text-red-300" aria-label="Delete workout"><Trash2 size={17}/></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="text-xs text-slate-500">Workout history reflects the sessions you enter in FitTrack. Calorie-burn values are estimates, not medical measurements.</p>
    </div>
  );
}
