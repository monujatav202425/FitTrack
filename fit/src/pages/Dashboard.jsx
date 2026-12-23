import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, Apple, ArrowUpRight, CalendarDays,
  Clock3, Dumbbell, Flame, RefreshCw, Scale, Target
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";
import toast from "react-hot-toast";
import api from "../services/api";
import Metric from "../components/Metric";

const number = (value) => Number(value || 0).toLocaleString();

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await api.get("/analytics");
      setData(response.data);
    } catch (err) {
      setError(true);
      toast.error(err.response?.data?.message || "Could not load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const summary = data?.summary;
  const days = useMemo(() => (data?.days || []).map((day) => ({
    ...day,
    label: new Date(`${day.date}T12:00:00`).toLocaleDateString("en-IN", {
      weekday: "short"
    })
  })), [data]);

  const macros = [
    { label: "Protein", value: summary?.macros?.protein, color: "bg-emerald-400" },
    { label: "Carbohydrates", value: summary?.macros?.carbohydrates, color: "bg-sky-400" },
    { label: "Fats", value: summary?.macros?.fats, color: "bg-violet-400" }
  ];
  const maxMacro = Math.max(1, ...macros.map((item) => Number(item.value || 0)));
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  if (loading) {
    return <div className="space-y-6 animate-pulse">
      <div className="h-20 rounded-2xl bg-slate-800/70" />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((item) => <div key={item} className="panel h-28" />)}
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="panel h-80 lg:col-span-2" />
        <div className="panel h-80" />
      </div>
    </div>;
  }

  if (error && !data) {
    return <section className="panel p-8 text-center max-w-xl mx-auto">
      <Activity className="mx-auto text-emerald-300 mb-3" size={32} />
      <h1 className="text-xl font-bold">Dashboard unavailable</h1>
      <p className="text-slate-400 text-sm mt-2">We couldn't retrieve your fitness summary. Check your connection and try again.</p>
      <button className="btn mt-5 inline-flex items-center gap-2" onClick={loadDashboard}>
        <RefreshCw size={16} /> Try again
      </button>
    </section>;
  }

  return <div className="space-y-7">
    <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div>
        <p className="text-emerald-300 text-sm font-semibold tracking-wider">YOUR FITNESS OVERVIEW</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-1">Dashboard</h1>
        <p className="text-slate-400 mt-2">A clear picture of your activity over the last 7 days.</p>
      </div>
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <CalendarDays size={17} className="text-emerald-300" /> {today}
      </div>
    </section>

    <section className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Metric label="Calories consumed" value={number(summary?.caloriesConsumed)} unit="kcal" icon={Apple} hint="Food entries logged" />
      <Metric label="Calories burned" value={number(summary?.caloriesBurned)} unit="kcal" icon={Flame} hint="Estimated from workouts" />
      <Metric label="Workout time" value={number(summary?.workoutMinutes)} unit="min" icon={Clock3} hint="Total training duration" />
      <Metric label="Workouts completed" value={number(summary?.workouts)} icon={Dumbbell} hint="Sessions recorded" />
    </section>

    <section className="grid lg:grid-cols-3 gap-4">
      <div className="panel p-5 lg:col-span-2 min-w-0">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="font-semibold text-lg">Weekly activity</h2>
            <p className="text-xs text-slate-500 mt-1">Daily calories consumed and burned</p>
          </div>
          <Activity className="text-emerald-300" />
        </div>
        <div className="h-64">
          {days.length > 0 ? <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={days} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="fittrackConsumed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#26364e" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#94a3b8" tickLine={false} />
              <YAxis stroke="#94a3b8" tickLine={false} />
              <Tooltip contentStyle={{ background: "#111c30", border: "1px solid #334155", borderRadius: 10 }} />
              <Area type="monotone" dataKey="caloriesConsumed" name="Consumed" stroke="#34d399" fill="url(#fittrackConsumed)" strokeWidth={2} />
              <Area type="monotone" dataKey="caloriesBurned" name="Burned" stroke="#60a5fa" fill="transparent" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer> : <div className="h-full grid place-items-center text-slate-500 text-sm">No activity data available yet.</div>}
        </div>
        <div className="flex flex-wrap gap-5 mt-3 text-xs text-slate-400">
          <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Calories consumed</span>
          <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-400" /> Calories burned</span>
        </div>
      </div>

      <div className="panel p-5">
        <h2 className="font-semibold text-lg">Nutrition overview</h2>
        <p className="text-xs text-slate-500 mt-1 mb-6">Macronutrients logged this week</p>
        <div className="space-y-6">
          {macros.map((item) => {
            const grams = Number(item.value || 0);
            const width = Math.max(0, (grams / maxMacro) * 100);
            return <div key={item.label}>
              <div className="flex justify-between items-center text-sm mb-2">
                <span className="text-slate-400">{item.label}</span>
                <strong>{Math.round(grams)} g</strong>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div className={`h-full rounded-full ${item.color}`} style={{ width: `${width}%` }} />
              </div>
            </div>;
          })}
        </div>
        <div className="border-t border-slate-800 mt-7 pt-5 flex items-center justify-between gap-2 text-sm">
          <span className="text-slate-400">Latest weight</span>
          <strong className="text-white">{summary?.latestWeight ? `${summary.latestWeight.weightKg} kg` : "Not recorded"}</strong>
        </div>
        {summary?.latestWeight?.bmi != null && <div className="flex items-center justify-between mt-3 text-sm">
          <span className="text-slate-400">Latest BMI</span><strong>{summary.latestWeight.bmi}</strong>
        </div>}
        <Link to="/nutrition" className="text-emerald-300 text-sm inline-flex items-center gap-1 mt-5 hover:text-emerald-200">View nutrition log <ArrowUpRight size={15} /></Link>
      </div>
    </section>

    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">Quick actions</h2>
        <span className="text-xs text-slate-500">Keep your progress up to date</span>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <Link to="/workouts" className="panel p-5 hover:border-emerald-400 transition-colors group">
          <Dumbbell className="text-emerald-300 mb-3" size={22} />
          <div className="flex items-center justify-between"><b>Log a workout</b><ArrowUpRight size={16} className="text-slate-500 group-hover:text-emerald-300" /></div>
          <p className="text-sm text-slate-400 mt-1">Record exercises, sets, reps and duration.</p>
        </Link>
        <Link to="/nutrition" className="panel p-5 hover:border-emerald-400 transition-colors group">
          <Apple className="text-emerald-300 mb-3" size={22} />
          <div className="flex items-center justify-between"><b>Add a meal</b><ArrowUpRight size={16} className="text-slate-500 group-hover:text-emerald-300" /></div>
          <p className="text-sm text-slate-400 mt-1">Track food, calories and macros.</p>
        </Link>
        <Link to="/weight" className="panel p-5 hover:border-emerald-400 transition-colors group">
          <Scale className="text-emerald-300 mb-3" size={22} />
          <div className="flex items-center justify-between"><b>Record weight</b><ArrowUpRight size={16} className="text-slate-500 group-hover:text-emerald-300" /></div>
          <p className="text-sm text-slate-400 mt-1">Update your weight and BMI history.</p>
        </Link>
      </div>
    </section>

    <p className="text-xs text-slate-500 flex items-center gap-2"><Target size={14} /> Dashboard figures are calculated from entries you record in FitTrack. Calorie burn is an estimate, not a medical measurement.</p>
  </div>;
}
