import { useEffect, useMemo, useState } from "react";
import {
  Scale, Trash2, Plus, TrendingUp, TrendingDown, CalendarDays,
  Ruler, Activity, Target, Info, LoaderCircle, ChevronDown
} from "lucide-react";
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip,
  XAxis, YAxis
} from "recharts";
import api from "../services/api";
import toast from "react-hot-toast";

const localDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function getBmiCategory(bmi) {
  if (bmi == null || !Number.isFinite(Number(bmi))) return { label: "Not available", tone: "slate", detail: "Record a measurement to calculate BMI." };
  const value = Number(bmi);
  if (value < 18.5) return { label: "Underweight", tone: "blue", detail: "Below the standard adult BMI range." };
  if (value < 25) return { label: "Healthy range", tone: "emerald", detail: "Within the standard adult BMI range." };
  if (value < 30) return { label: "Overweight", tone: "amber", detail: "Above the standard adult BMI range." };
  return { label: "Obesity range", tone: "rose", detail: "At or above the standard adult BMI threshold." };
}

function MetricCard({ icon: Icon, label, value, unit, caption, tone = "emerald" }) {
  const colors = {
    emerald: "bg-emerald-400/10 text-emerald-300",
    blue: "bg-blue-400/10 text-blue-300",
    violet: "bg-violet-400/10 text-violet-300",
    amber: "bg-amber-400/10 text-amber-300"
  };
  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-400">{label}</p>
        <span className={`rounded-xl p-2 ${colors[tone]}`}><Icon size={18}/></span>
      </div>
      <p className="mt-3 text-2xl font-bold text-white">{value}<span className="ml-1 text-sm font-medium text-slate-500">{unit}</span></p>
      {caption && <p className="mt-1 text-xs text-slate-500">{caption}</p>}
    </div>
  );
}

export default function Weight() {
  const [weightKg, setWeight] = useState("");
  const [heightCm, setHeight] = useState("");
  const [recordDate, setRecordDate] = useState(() => localDateString(new Date()));
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [period, setPeriod] = useState("All");

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/weight");
      const records = response.data.records || [];
      setItems(records);
      if (records[0]?.heightCm) setHeight(String(records[0].heightCm));
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load weight history");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const latest = items[0] || null;
  const previous = items[1] || null;
  const weightChange = latest && previous ? Number((latest.weightKg - previous.weightKg).toFixed(1)) : null;
  const bmiInfo = getBmiCategory(latest?.bmi);

  const chartItems = useMemo(() => {
    const selected = period === "All" ? items : items.filter(record => {
      const days = Number(period);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - days);
      return new Date(record.recordedAt) >= cutoff;
    });
    return [...selected].reverse().map(record => ({
      date: new Date(record.recordedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      fullDate: new Date(record.recordedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      weight: Number(record.weightKg)
    }));
  }, [items, period]);

  const lowest = items.length ? Math.min(...items.map(record => Number(record.weightKg))) : null;
  const highest = items.length ? Math.max(...items.map(record => Number(record.weightKg))) : null;

  async function submit(event) {
    event.preventDefault();
    const weight = Number(weightKg);
    const height = Number(heightCm);
    if (!(weight >= 20 && weight <= 400)) {
      toast.error("Weight must be between 20 and 400 kg");
      return;
    }
    if (!(height >= 80 && height <= 250)) {
      toast.error("Height must be between 80 and 250 cm");
      return;
    }

    setSaving(true);
    try {
      await api.post("/weight", {
        weightKg: weight,
        heightCm: height,
        recordedAt: new Date(`${recordDate}T12:00:00`).toISOString()
      });
      setWeight("");
      toast.success("Measurement saved successfully");
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save measurement");
    } finally {
      setSaving(false);
    }
  }

  async function removeRecord(id) {
    if (!window.confirm("Delete this weight record?")) return;
    try {
      await api.delete(`/weight/${id}`);
      setItems(current => current.filter(record => record._id !== id));
      toast.success("Weight record deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  }

  const bmiPosition = latest
    ? Math.min(Math.max(((Number(latest.bmi) - 15) / 25) * 100, 0), 100)
    : 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wider text-emerald-300">BODY METRICS</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Weight & BMI</h1>
          <p className="mt-1 text-slate-400">Track body measurements and understand your progress over time.</p>
        </div>
        <a href="#record-measurement" className="btn inline-flex items-center justify-center gap-2 no-underline">
          <Plus size={17}/> Record weight
        </a>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={Scale} label="Latest weight" value={latest ? latest.weightKg : "—"} unit={latest ? "kg" : ""} caption={latest ? "Most recent measurement" : "No record yet"} tone="emerald"/>
        <MetricCard icon={Activity} label="Latest BMI" value={latest ? latest.bmi : "—"} unit="" caption={bmiInfo.label} tone="blue"/>
        <MetricCard icon={Ruler} label="Height" value={latest ? latest.heightCm : heightCm || "—"} unit={latest || heightCm ? "cm" : ""} caption="Height used for BMI" tone="violet"/>
        <MetricCard
          icon={weightChange == null ? Target : weightChange > 0 ? TrendingUp : weightChange < 0 ? TrendingDown : Activity}
          label="Change from previous"
          value={weightChange == null ? "—" : `${weightChange > 0 ? "+" : ""}${weightChange}`}
          unit={weightChange == null ? "" : "kg"}
          caption={previous ? "Compared with prior entry" : "Add another record to compare"}
          tone="amber"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Weight trend</h2>
              <p className="mt-1 text-xs text-slate-500">Your recorded measurements over time</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-400">
              Period
              <span className="relative">
                <select value={period} onChange={event => setPeriod(event.target.value)} className="w-32 appearance-none pr-8">
                  <option value="All">All time</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="180">6 months</option>
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"/>
              </span>
            </label>
          </div>
          <div className="mt-5 h-64">
            {loading ? (
              <div className="grid h-full place-items-center text-sm text-slate-400">Loading weight history...</div>
            ) : chartItems.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartItems} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                  <CartesianGrid stroke="#26364e" strokeDasharray="3 3"/>
                  <XAxis dataKey="date" stroke="#94a3b8" tickLine={false} minTickGap={18}/>
                  <YAxis stroke="#94a3b8" tickLine={false} domain={["dataMin - 2", "dataMax + 2"]} width={48}/>
                  <Tooltip
                    contentStyle={{ background: "#111c30", border: "1px solid #334155", borderRadius: 10 }}
                    labelStyle={{ color: "#cbd5e1" }}
                    formatter={(value) => [`${value} kg`, "Weight"]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate || ""}
                  />
                  <Line type="monotone" dataKey="weight" stroke="#34d399" strokeWidth={3}
                    dot={{ r: 4, fill: "#34d399", stroke: "#0b1120", strokeWidth: 2 }}
                    activeDot={{ r: 6 }} connectNulls/>
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-center">
                <div><Scale size={28} className="mx-auto mb-2 text-slate-600"/><p className="text-sm text-slate-400">No weight data for this period.</p><p className="mt-1 text-xs text-slate-500">Record a measurement to see your trend.</p></div>
              </div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-5 text-xs text-slate-400">
            <span>Lowest: <strong className="text-white">{lowest == null ? "—" : `${lowest} kg`}</strong></span>
            <span>Highest: <strong className="text-white">{highest == null ? "—" : `${highest} kg`}</strong></span>
          </div>
        </div>

        <div className="panel p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-blue-400/10 p-2 text-blue-300"><Activity size={18}/></span>
            <h2 className="text-lg font-semibold text-white">BMI overview</h2>
          </div>
          <div className="mt-5">
            <p className="text-sm text-slate-400">Your latest BMI</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-white">{latest?.bmi ?? "—"}</span>
              <span className="text-sm text-slate-500">kg/m²</span>
            </div>
            <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
              bmiInfo.tone === "emerald" ? "bg-emerald-400/10 text-emerald-300" :
              bmiInfo.tone === "blue" ? "bg-blue-400/10 text-blue-300" :
              bmiInfo.tone === "amber" ? "bg-amber-400/10 text-amber-300" :
              bmiInfo.tone === "rose" ? "bg-rose-400/10 text-rose-300" : "bg-slate-700 text-slate-300"
            }`}>{bmiInfo.label}</span>
            <p className="mt-2 text-xs text-slate-400">{bmiInfo.detail}</p>
          </div>
          <div className="mt-6">
            <div className="mb-2 flex justify-between text-[11px] text-slate-500"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
            <div className="relative flex h-3 overflow-hidden rounded-full">
              <div className="w-[14%] bg-blue-400"/>
              <div className="w-[26%] bg-emerald-400"/>
              <div className="w-[20%] bg-amber-400"/>
              <div className="flex-1 bg-rose-400"/>
              {latest && <div className="absolute top-[-3px] h-5 w-1 rounded bg-white shadow" style={{ left: `${bmiPosition}%` }}/>}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-y-2 text-xs text-slate-400">
              <span>Below 18.5 · Underweight</span><span>18.5–24.9 · Healthy</span>
              <span>25–29.9 · Overweight</span><span>30+ · Obesity range</span>
            </div>
          </div>
          <div className="mt-5 flex gap-2 rounded-xl border border-slate-700 bg-slate-900/50 p-3 text-xs text-slate-400">
            <Info size={16} className="mt-0.5 shrink-0 text-blue-300"/>
            BMI is a screening measure, not a diagnosis. Adult BMI categories are not suitable for people under 20; children and teens need age- and sex-specific interpretation.
          </div>
        </div>
      </section>

      <form id="record-measurement" onSubmit={submit} className="panel scroll-mt-24 p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="rounded-xl bg-emerald-400/10 p-2 text-emerald-300"><Plus size={20}/></span>
          <div>
            <h2 className="font-semibold text-white">Record measurement</h2>
            <p className="text-xs text-slate-400">Add your current weight and height.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="field">Weight (kg)
            <input type="number" min="20" max="400" step="0.1" required value={weightKg}
              onChange={event => setWeight(event.target.value)} placeholder="e.g. 68.5"/>
          </label>
          <label className="field">Height (cm)
            <input type="number" min="80" max="250" step="0.1" required value={heightCm}
              onChange={event => setHeight(event.target.value)} placeholder="e.g. 172"/>
          </label>
          <label className="field">Measurement date
            <input type="date" required max={localDateString(new Date())} value={recordDate}
              onChange={event => setRecordDate(event.target.value)}/>
          </label>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={saving} className="btn inline-flex items-center gap-2 disabled:opacity-60">
            {saving ? <LoaderCircle size={17} className="animate-spin"/> : <Plus size={17}/>}
            {saving ? "Saving..." : "Save measurement"}
          </button>
          <p className="text-xs text-slate-500">BMI is calculated automatically when you save.</p>
        </div>
      </form>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-white">Measurement history</h2>
            <p className="mt-1 text-sm text-slate-400">{items.length} record{items.length === 1 ? "" : "s"} saved</p>
          </div>
        </div>
        {loading ? (
          <div className="panel p-8 text-center text-slate-400">Loading records...</div>
        ) : items.length === 0 ? (
          <div className="panel p-9 text-center">
            <Scale size={28} className="mx-auto mb-3 text-slate-600"/>
            <h3 className="font-semibold text-white">No measurements yet</h3>
            <p className="mt-1 text-sm text-slate-400">Save your first measurement to start tracking your progress.</p>
          </div>
        ) : (
          <div className="panel overflow-hidden">
            <div className="hidden grid-cols-[1.2fr_1fr_1fr_1fr_auto] gap-3 border-b border-slate-800 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:grid">
              <span>Date</span><span>Weight</span><span>Height</span><span>BMI</span><span>Action</span>
            </div>
            <div className="divide-y divide-slate-800">
              {items.map(record => (
                <div key={record._id} className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-[1.2fr_1fr_1fr_1fr_auto] sm:items-center sm:px-5">
                  <div className="col-span-2 sm:col-span-1">
                    <p className="flex items-center gap-2 text-sm font-medium text-white"><CalendarDays size={14} className="text-emerald-300"/>{new Date(record.recordedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>
                  <div><p className="text-[11px] text-slate-500 sm:hidden">Weight</p><p className="text-sm text-white">{record.weightKg} kg</p></div>
                  <div><p className="text-[11px] text-slate-500 sm:hidden">Height</p><p className="text-sm text-white">{record.heightCm} cm</p></div>
                  <div><p className="text-[11px] text-slate-500 sm:hidden">BMI</p><p className="text-sm text-white">{record.bmi}</p></div>
                  <button type="button" onClick={() => removeRecord(record._id)}
                    className="col-span-2 justify-self-end rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-red-400/40 hover:text-red-300 sm:col-span-1"
                    aria-label="Delete measurement"><Trash2 size={16}/></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500">Your records are private to your account. Weight and BMI values are based on the measurements you enter and should not be used alone to assess health.</p>
    </div>
  );
}
