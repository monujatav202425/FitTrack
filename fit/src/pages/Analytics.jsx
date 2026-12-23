import { useEffect, useMemo, useState } from "react";
import {
  Activity, Apple, Dumbbell, Flame, Clock3, TrendingUp,
  RefreshCw, Target, Scale, Beef, Wheat, Droplets
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Legend,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import api from "../services/api";
import toast from "react-hot-toast";

const number = value => Number(value || 0).toLocaleString("en-IN");
const periods = [
  { label: "7 days", value: "7" },
  { label: "30 days", value: "30" },
  { label: "90 days", value: "90" }
];

function StatCard({ icon: Icon, label, value, unit, note, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-400/10 text-emerald-300",
    blue: "bg-blue-400/10 text-blue-300",
    violet: "bg-violet-400/10 text-violet-300",
    amber: "bg-amber-400/10 text-amber-300"
  };
  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-400">{label}</p>
        <span className={`rounded-xl p-2 ${tones[tone]}`}><Icon size={18}/></span>
      </div>
      <p className="mt-3 text-2xl font-bold text-white">{value}<span className="ml-1 text-sm font-medium text-slate-500">{unit}</span></p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

function EmptyChart({ message = "No data available for this period." }) {
  return <div className="grid h-full place-items-center text-center text-sm text-slate-500">{message}</div>;
}

const chartTooltipStyle = {
  background: "#111c30",
  border: "1px solid #334155",
  borderRadius: 10
};

export default function Analytics() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState("7");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function loadAnalytics() {
    setLoading(true);
    setError(false);
    try {
      // Current API returns a seven-day aggregate. Longer periods are not
      // requested from the backend until its endpoint supports date ranges.
      const response = await api.get("/analytics");
      setData(response.data);
    } catch (err) {
      setError(true);
      toast.error(err.response?.data?.message || "Could not load analytics");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadAnalytics(); }, []);

  const days = useMemo(() => (data?.days || []).map(day => ({
    ...day,
    label: new Date(`${day.date}T12:00:00`).toLocaleDateString("en-IN", {
      weekday: "short", day: "numeric"
    })
  })), [data]);

  const summary = data?.summary || {};
  const macros = [
    { label: "Protein", value: Number(summary.macros?.protein || 0), icon: Beef, tone: "text-blue-300", bar: "bg-blue-400" },
    { label: "Carbohydrates", value: Number(summary.macros?.carbohydrates || 0), icon: Wheat, tone: "text-amber-300", bar: "bg-amber-400" },
    { label: "Fats", value: Number(summary.macros?.fats || 0), icon: Droplets, tone: "text-rose-300", bar: "bg-rose-400" }
  ];
  const macroTotal = macros.reduce((sum, item) => sum + item.value, 0);
  const activeDays = days.filter(day => day.workoutMinutes > 0).length;
  const averageWorkout = summary.workouts ? Math.round(summary.workoutMinutes / summary.workouts) : 0;

  if (loading) {
    return <div className="space-y-5 animate-pulse">
      <div className="h-20 rounded-2xl bg-slate-800/70"/>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map(item => <div key={item} className="panel h-28"/>)}</div>
      <div className="grid gap-4 lg:grid-cols-2"><div className="panel h-80"/><div className="panel h-80"/></div>
    </div>;
  }

  if (error && !data) {
    return <section className="panel mx-auto max-w-xl p-8 text-center">
      <Activity size={32} className="mx-auto mb-3 text-emerald-300"/>
      <h1 className="text-xl font-bold text-white">Analytics unavailable</h1>
      <p className="mt-2 text-sm text-slate-400">We couldn't retrieve your fitness reports. Check your connection and try again.</p>
      <button type="button" onClick={loadAnalytics} className="btn mt-5 inline-flex items-center gap-2"><RefreshCw size={16}/> Try again</button>
    </section>;
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wider text-emerald-300">FITNESS INSIGHTS</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Analytics</h1>
          <p className="mt-1 text-slate-400">Understand your activity, nutrition and training consistency.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-400" htmlFor="analytics-period">Report range</label>
          <select id="analytics-period" value={period} onChange={event => setPeriod(event.target.value)} className="w-32">
            {periods.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <button type="button" onClick={loadAnalytics} className="btn-secondary p-2" aria-label="Refresh analytics"><RefreshCw size={17}/></button>
        </div>
      </section>

      {period !== "7" && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-amber-200">
          The current analytics API provides a 7-day report. The longer range selector is displayed for planning, but charts continue to show the available 7-day data until the backend supports longer ranges.
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Apple} label="Calories consumed" value={number(summary.caloriesConsumed)} unit="kcal" note="Logged food entries" tone="emerald"/>
        <StatCard icon={Flame} label="Calories burned" value={number(summary.caloriesBurned)} unit="kcal" note="Estimated from workouts" tone="blue"/>
        <StatCard icon={Clock3} label="Workout duration" value={number(summary.workoutMinutes)} unit="min" note="Total recorded time" tone="violet"/>
        <StatCard icon={Dumbbell} label="Workout sessions" value={number(summary.workouts)} unit="" note={`${activeDays} active day(s) this week`} tone="amber"/>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="panel min-w-0 p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white">Calories consumed vs burned</h2>
            <p className="mt-1 text-xs text-slate-500">Daily totals from your food and workout logs</p>
          </div>
          <div className="h-72">
            {days.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={days} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#26364e" strokeDasharray="3 3"/>
                  <XAxis dataKey="label" stroke="#94a3b8" tickLine={false}/>
                  <YAxis stroke="#94a3b8" tickLine={false}/>
                  <Tooltip contentStyle={chartTooltipStyle}/>
                  <Legend/>
                  <Bar dataKey="caloriesConsumed" name="Consumed" fill="#34d399" radius={[5,5,0,0]}/>
                  <Bar dataKey="caloriesBurned" name="Burned" fill="#60a5fa" radius={[5,5,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart/>}
          </div>
        </div>

        <div className="panel min-w-0 p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white">Workout activity</h2>
            <p className="mt-1 text-xs text-slate-500">Training minutes recorded each day</p>
          </div>
          <div className="h-72">
            {days.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={days} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#26364e" strokeDasharray="3 3"/>
                  <XAxis dataKey="label" stroke="#94a3b8" tickLine={false}/>
                  <YAxis stroke="#94a3b8" tickLine={false}/>
                  <Tooltip contentStyle={chartTooltipStyle} formatter={value => [`${value} min`, "Workout time"]}/>
                  <Bar dataKey="workoutMinutes" name="Minutes" fill="#a78bfa" radius={[5,5,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart/>}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Nutrition breakdown</h2>
              <p className="mt-1 text-xs text-slate-500">Macronutrients logged during this report period</p>
            </div>
            <Apple className="text-emerald-300"/>
          </div>
          {macroTotal > 0 ? (
            <>
              <div className="mb-5 flex h-4 overflow-hidden rounded-full bg-slate-800">
                {macros.map(item => <div key={item.label} className={item.bar} style={{ width: `${item.value / macroTotal * 100}%` }} title={`${item.label}: ${Math.round(item.value)} g`}/>)}
              </div>
              <div className="space-y-4">
                {macros.map(item => {
                  const Icon = item.icon;
                  return <div key={item.label}>
                    <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                      <span className={`flex items-center gap-2 ${item.tone}`}><Icon size={16}/>{item.label}</span>
                      <strong className="text-white">{Math.round(item.value)} g</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div className={`h-full rounded-full ${item.bar}`} style={{ width: `${item.value / macroTotal * 100}%` }}/>
                    </div>
                  </div>;
                })}
              </div>
            </>
          ) : <EmptyChart message="No nutrition entries recorded for this period."/>}
        </div>

        <div className="panel p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2">
            <TrendingUp className="text-emerald-300"/>
            <div>
              <h2 className="text-lg font-semibold text-white">Activity summary</h2>
              <p className="mt-1 text-xs text-slate-500">Highlights calculated from your records</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <span className="text-sm text-slate-400">Workout sessions</span><strong className="text-white">{number(summary.workouts)}</strong>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <span className="text-sm text-slate-400">Average session length</span><strong className="text-white">{averageWorkout} min</strong>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <span className="text-sm text-slate-400">Active workout days</span><strong className="text-white">{activeDays} / 7</strong>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <span className="text-sm text-slate-400">Net logged calories</span><strong className="text-white">{number((summary.caloriesConsumed || 0) - (summary.caloriesBurned || 0))} kcal</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm text-slate-400"><Scale size={15}/> Latest weight</span>
              <strong className="text-white">{summary.latestWeight ? `${summary.latestWeight.weightKg} kg` : "Not recorded"}</strong>
            </div>
          </div>
          {summary.latestWeight?.bmi != null && (
            <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900/50 p-3">
              <p className="text-xs text-slate-500">Latest recorded BMI</p>
              <p className="mt-1 text-2xl font-bold text-white">{summary.latestWeight.bmi}</p>
              <p className="text-xs text-slate-500">BMI is a screening measure, not a diagnosis.</p>
            </div>
          )}
        </div>
      </section>

      <div className="flex items-start gap-2 text-xs text-slate-500">
        <Target size={15} className="mt-0.5 shrink-0"/>
        Analytics are calculated from entries you record in FitTrack. Calorie burn is an estimate; these charts are not wearable-device measurements or medical assessments.
      </div>
    </div>
  );
}
