import { useEffect, useState } from "react";
import { Activity, Apple, CalendarDays, Clock3, Dumbbell, Flame, RefreshCw, ShieldCheck, UserPlus, Users, Weight } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

function StatCard({ title, value, detail, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-black tracking-tight text-white">{Number(value || 0).toLocaleString("en-IN")}</p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300"><Icon size={21} /></span>
      </div>
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOverview() {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin/overview");
      setData(response.data);
    } catch (err) {
      const message = err.response?.data?.message || "Unable to load admin overview.";
      setError(message);
      if (err.response?.status === 403 || err.response?.status === 503) toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOverview(); }, []);

  if (loading && !data) {
    return <div className="grid min-h-64 place-items-center text-sm text-emerald-300">Loading admin overview...</div>;
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-amber-400/20 bg-amber-400/5 p-6">
        <div className="flex items-center gap-3 text-amber-300"><ShieldCheck size={22} /><h1 className="text-lg font-bold">Admin access unavailable</h1></div>
        <p className="mt-3 text-sm leading-6 text-slate-300">{error}</p>
        <p className="mt-2 text-sm leading-6 text-slate-400">To enable the admin dashboard, set ADMIN_EMAIL to the email address of the admin account in backend/.env, restart the backend, then sign in with that account.</p>
        <button onClick={loadOverview} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950"><RefreshCw size={16} /> Try again</button>
      </div>
    );
  }

  const totals = data?.totals || {};
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-400">Administration</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white">Admin Dashboard</h1>
          <p className="mt-2 text-sm text-slate-400">Platform-wide activity and account overview.</p>
        </div>
        <button onClick={loadOverview} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh data
        </button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-emerald-400/15 bg-emerald-400/5 px-4 py-3 text-xs text-emerald-200">
        <ShieldCheck size={16} /> Admin-only area. Statistics are aggregated across all FitTrack accounts.
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Registered users" value={totals.users} detail={`+${totals.newUsersLast7Days || 0} in the last 7 days`} icon={Users} />
        <StatCard title="Workout sessions" value={totals.workouts} detail="Total sessions recorded" icon={Dumbbell} />
        <StatCard title="Meal entries" value={totals.meals} detail="Total nutrition records" icon={Apple} />
        <StatCard title="Weight records" value={totals.weightEntries} detail="Total measurements saved" icon={Weight} />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Calories burned" value={totals.caloriesBurned} detail="Across all workout records" icon={Flame} />
        <StatCard title="Workout time" value={totals.workoutMinutes} detail="Total minutes logged" icon={Clock3} />
        <StatCard title="Calories logged" value={totals.caloriesLogged} detail="Across all meal records" icon={Activity} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111c2d]">
          <div className="flex items-center justify-between border-b border-slate-800 p-5">
            <div><h2 className="font-bold text-white">Recently registered users</h2><p className="mt-1 text-xs text-slate-500">Latest 5 accounts</p></div>
            <UserPlus className="text-emerald-300" size={20} />
          </div>
          <div className="divide-y divide-slate-800">
            {data?.recentUsers?.length ? data.recentUsers.map((user) => (
              <div key={user._id} className="flex items-center gap-3 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 font-bold text-emerald-300">{user.name?.[0]?.toUpperCase() || "U"}</div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-200">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
                <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(user.createdAt)}</span>
              </div>
            )) : <p className="p-5 text-sm text-slate-500">No user records found.</p>}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111c2d]">
          <div className="flex items-center justify-between border-b border-slate-800 p-5">
            <div><h2 className="font-bold text-white">Recent workout activity</h2><p className="mt-1 text-xs text-slate-500">Latest 5 workout entries</p></div>
            <CalendarDays className="text-cyan-300" size={20} />
          </div>
          <div className="divide-y divide-slate-800">
            {data?.recentWorkouts?.length ? data.recentWorkouts.map((workout) => (
              <div key={workout.id} className="flex items-center gap-3 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Dumbbell size={18} /></div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-200">{workout.workoutName}</p><p className="truncate text-xs text-slate-500">{workout.user?.name || "Unknown user"} · {workout.durationMinutes} min</p></div>
                <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(workout.workoutDate)}</span>
              </div>
            )) : <p className="p-5 text-sm text-slate-500">No workout records found.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
