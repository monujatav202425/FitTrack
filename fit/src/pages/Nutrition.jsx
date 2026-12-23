import { useEffect, useMemo, useState } from "react";
import {
  Trash2, Plus, Flame, Beef, Wheat, Droplets,
  CalendarDays, Search, Utensils, Coffee, Sun, Moon, Cookie,
  ChevronLeft, ChevronRight, LoaderCircle
} from "lucide-react";
import api from "../services/api";
import toast from "react-hot-toast";
import IndianFoodPicker from "../components/IndianFoodPicker";

const mealTypes = [
  { name: "Breakfast", icon: Coffee },
  { name: "Lunch", icon: Sun },
  { name: "Dinner", icon: Moon },
  { name: "Snack", icon: Cookie }
];

const blankMeal = () => ({
  foodName: "",
  quantity: "1",
  calories: "",
  protein: "0",
  carbohydrates: "0",
  fats: "0",
  mealType: "Breakfast"
});

const localDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (value) => new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

function SummaryCard({ icon: Icon, title, value, unit, tone = "emerald" }) {
  const tones = {
    emerald: "bg-emerald-400/10 text-emerald-300",
    blue: "bg-blue-400/10 text-blue-300",
    amber: "bg-amber-400/10 text-amber-300",
    rose: "bg-rose-400/10 text-rose-300"
  };
  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-400">{title}</p>
        <span className={`rounded-xl p-2 ${tones[tone]}`}><Icon size={18}/></span>
      </div>
      <p className="mt-3 text-2xl font-bold text-white">{value}<span className="ml-1 text-sm font-medium text-slate-500">{unit}</span></p>
    </div>
  );
}

function MacroBar({ label, value, total, color, icon: Icon }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 text-slate-300"><Icon size={15} className={color}/> {label}</span>
        <span className="font-semibold text-white">{Math.round(value * 10) / 10} g</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${color.replace("text-", "bg-")}`} style={{ width: `${total > 0 ? (value / total) * 100 : 0}%` }}/>
      </div>
    </div>
  );
}

export default function Nutrition() {
  const [form, setForm] = useState(blankMeal);
  const [items, setItems] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => localDateString(new Date()));
  const [calorieGoal, setCalorieGoal] = useState("2000");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/meals");
      setItems(response.data.meals || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load food log");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const dayItems = useMemo(() => items.filter(item => {
    const date = new Date(item.mealDate || item.createdAt);
    return localDateString(date) === selectedDate;
  }), [items, selectedDate]);

  const totals = useMemo(() => dayItems.reduce((acc, item) => ({
    calories: acc.calories + (Number(item.calories) || 0),
    protein: acc.protein + (Number(item.protein) || 0),
    carbohydrates: acc.carbohydrates + (Number(item.carbohydrates) || 0),
    fats: acc.fats + (Number(item.fats) || 0)
  }), { calories: 0, protein: 0, carbohydrates: 0, fats: 0 }), [dayItems]);

  const visibleItems = useMemo(() => dayItems.filter(item => {
    const matchesSearch = item.foodName?.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (filterType === "All" || item.mealType === filterType);
  }), [dayItems, search, filterType]);

  const caloriePercent = Math.min(
    (totals.calories / Math.max(Number(calorieGoal) || 1, 1)) * 100, 100
  );

  function changeDate(offset) {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + offset);
    setSelectedDate(localDateString(date));
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.foodName.trim()) {
      toast.error("Enter a food name");
      return;
    }
    if (form.calories === "" || Number(form.calories) < 0) {
      toast.error("Enter valid calories");
      return;
    }

    const payload = {
      ...form,
      foodName: form.foodName.trim(),
      quantity: Number(form.quantity),
      calories: Number(form.calories),
      protein: Number(form.protein),
      carbohydrates: Number(form.carbohydrates),
      fats: Number(form.fats),
      mealDate: new Date(`${selectedDate}T12:00:00`).toISOString()
    };

    setSaving(true);
    try {
      await api.post("/meals", payload);
      toast.success("Food added to your diary");
      setForm(blankMeal());
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not add meal");
    } finally {
      setSaving(false);
    }
  }

  function handleUseFoodInForm(selection) {
    setForm((current) => ({
      ...current,
      foodName: selection.foodName,
      quantity: selection.quantity,
      calories: selection.calories,
      protein: selection.protein,
      carbohydrates: selection.carbohydrates,
      fats: selection.fats,
      fiber: selection.fiber,
      foodCode: selection.foodCode,
      source: selection.source,
    }));
    toast.success(`Loaded ${selection.food.name} (${selection.grams}g) into form`);
    document.getElementById("add-food-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleQuickAddFood(selection) {
    const payload = {
      foodName: selection.foodName,
      quantity: Number(selection.quantity) || 1,
      calories: Number(selection.calories) || 0,
      protein: Number(selection.protein) || 0,
      carbohydrates: Number(selection.carbohydrates) || 0,
      fats: Number(selection.fats) || 0,
      fiber: selection.fiber,
      foodCode: selection.foodCode,
      source: selection.source,
      mealType: form.mealType,
      mealDate: new Date(`${selectedDate}T12:00:00`).toISOString(),
    };

    setSaving(true);
    try {
      await api.post("/meals", payload);
      toast.success(`Added ${selection.food.name} (${selection.grams}g) to ${form.mealType}`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not add meal");
    } finally {
      setSaving(false);
    }
  }

  async function removeMeal(id) {
    if (!window.confirm("Remove this food entry?")) return;
    try {
      await api.delete(`/meals/${id}`);
      setItems(current => current.filter(item => item._id !== id));
      toast.success("Food entry removed");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete entry");
    }
  }

  const groupedMeals = mealTypes.map(type => ({
    ...type,
    meals: visibleItems.filter(item => item.mealType === type.name)
  }));

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wider text-emerald-300">NUTRITION</p>
          <h1 className="mt-1 text-3xl font-bold text-white">Food & calories</h1>
          <p className="mt-1 text-slate-400">Understand what you eat and keep track of your daily nutrition.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => changeDate(-1)} className="btn-secondary p-2" aria-label="Previous day"><ChevronLeft size={18}/></button>
          <label className="relative">
            <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-300"/>
            <input aria-label="Select nutrition date" type="date" value={selectedDate} max={localDateString(new Date())}
              onChange={e => setSelectedDate(e.target.value)} className="min-w-0 pl-9 sm:w-44"/>
          </label>
          <button type="button" onClick={() => changeDate(1)} disabled={selectedDate >= localDateString(new Date())}
            className="btn-secondary p-2 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next day"><ChevronRight size={18}/></button>
        </div>
      </section>

      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-400">Nutrition summary</p>
            <h2 className="mt-1 text-lg font-semibold text-white">{selectedDate === localDateString(new Date()) ? "Today's intake" : formatDate(selectedDate)}</h2>
          </div>
          <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">{dayItems.length} food entries</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard icon={Flame} title="Calories" value={Math.round(totals.calories).toLocaleString()} unit="kcal" tone="emerald"/>
          <SummaryCard icon={Beef} title="Protein" value={Math.round(totals.protein)} unit="g" tone="blue"/>
          <SummaryCard icon={Wheat} title="Carbohydrates" value={Math.round(totals.carbohydrates)} unit="g" tone="amber"/>
          <SummaryCard icon={Droplets} title="Fats" value={Math.round(totals.fats)} unit="g" tone="rose"/>
        </div>

        <div className="mt-6 rounded-xl border border-slate-700/70 bg-slate-900/50 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-white">Daily calorie goal</p>
              <p className="text-xs text-slate-500">Personalize this target to your needs.</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-400">
              Goal
              <input type="number" min="1" max="10000" value={calorieGoal}
                onChange={e => setCalorieGoal(e.target.value)} className="w-24"/>
              kcal
            </label>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${caloriePercent}%` }}/>
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-400">
            <span>{Math.round(totals.calories).toLocaleString()} kcal consumed</span>
            <span>{Math.max((Number(calorieGoal) || 0) - Math.round(totals.calories), 0).toLocaleString()} kcal remaining</span>
          </div>
          {totals.calories > Number(calorieGoal) && <p className="mt-2 text-xs text-amber-300">Your logged intake is above this target.</p>}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <MacroBar label="Protein" value={totals.protein} total={totals.protein + totals.carbohydrates + totals.fats} color="text-blue-400" icon={Beef}/>
          <MacroBar label="Carbs" value={totals.carbohydrates} total={totals.protein + totals.carbohydrates + totals.fats} color="text-amber-400" icon={Wheat}/>
          <MacroBar label="Fats" value={totals.fats} total={totals.protein + totals.carbohydrates + totals.fats} color="text-rose-400" icon={Droplets}/>
        </div>
      </section>

      <IndianFoodPicker
        mealType={form.mealType}
        mealTypes={mealTypes.map((t) => t.name)}
        onMealTypeChange={(mealType) => setForm((current) => ({ ...current, mealType }))}
        onUseInForm={handleUseFoodInForm}
        onQuickAdd={handleQuickAddFood}
        saving={saving}
      />

      <form id="add-food-form" onSubmit={submit} className="panel scroll-mt-24 p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="rounded-xl bg-emerald-400/10 p-2 text-emerald-300"><Plus size={20}/></span>
          <div>
            <h2 className="font-semibold text-white">Add food entry</h2>
            <p className="text-xs text-slate-400">Log a meal for {formatDate(selectedDate)}.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="field sm:col-span-2 lg:col-span-1">Food name
            <input required maxLength="120" value={form.foodName}
              onChange={e => setForm({ ...form, foodName: e.target.value })} placeholder="e.g. Oats, eggs, rice"/>
          </label>
          <label className="field">Meal category
            <select value={form.mealType} onChange={e => setForm({ ...form, mealType: e.target.value })}>
              {mealTypes.map(type => <option key={type.name}>{type.name}</option>)}
            </select>
          </label>
          <label className="field">Quantity / servings
            <input type="number" min="0.1" max="100" step="0.1" required value={form.quantity}
              onChange={e => setForm({ ...form, quantity: e.target.value })}/>
          </label>
          {[
            ["calories", "Calories (kcal)", "0"],
            ["protein", "Protein (g)", "0"],
            ["carbohydrates", "Carbohydrates (g)", "0"],
            ["fats", "Fats (g)", "0"]
          ].map(([key, label]) => (
            <label className="field" key={key}>{label}
              <input type="number" min="0" max="100000" step="0.1" required={key === "calories"}
                value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} placeholder={label === "Calories (kcal)" ? "e.g. 250" : "0"}/>
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="submit" disabled={saving} className="btn inline-flex items-center gap-2 disabled:opacity-60">
            {saving ? <LoaderCircle size={17} className="animate-spin"/> : <Plus size={17}/>}
            {saving ? "Adding..." : "Add to food diary"}
          </button>
          <button type="button" onClick={() => setForm(blankMeal())} className="btn-secondary">Clear form</button>
        </div>
      </form>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Food diary</h2>
            <p className="mt-1 text-sm text-slate-400">Entries grouped by meal category.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(180px,1fr)_140px]">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/>
              <input className="pl-9" aria-label="Search food entries" placeholder="Search food..." value={search} onChange={e => setSearch(e.target.value)}/>
            </div>
            <select aria-label="Filter meal category" value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option>All</option>{mealTypes.map(type => <option key={type.name}>{type.name}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="panel p-10 text-center text-slate-400">Loading food diary...</div>
        ) : visibleItems.length === 0 ? (
          <div className="panel p-10 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300"><Utensils size={22}/></div>
            <h3 className="font-semibold text-white">No food entries found</h3>
            <p className="mt-1 text-sm text-slate-400">Add a meal above or change the selected date and filters.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedMeals.filter(group => group.meals.length > 0).map(group => {
              const GroupIcon = group.icon;
              return (
                <div key={group.name} className="panel overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                    <h3 className="flex items-center gap-2 font-semibold text-white"><GroupIcon size={17} className="text-emerald-300"/>{group.name}</h3>
                    <span className="text-xs text-slate-500">{group.meals.length} item{group.meals.length === 1 ? "" : "s"}</span>
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {group.meals.map(meal => (
                      <div key={meal._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="font-medium text-white">{meal.foodName}</p>
                          <p className="mt-1 text-xs text-slate-400">{meal.quantity} serving(s) · {meal.calories} kcal</p>
                          <div className="mt-2 flex flex-wrap gap-2 text-xs">
                            <span className="rounded-md bg-blue-400/10 px-2 py-1 text-blue-300">P {meal.protein}g</span>
                            <span className="rounded-md bg-amber-400/10 px-2 py-1 text-amber-300">C {meal.carbohydrates}g</span>
                            <span className="rounded-md bg-rose-400/10 px-2 py-1 text-rose-300">F {meal.fats}g</span>
                            {Number(meal.fiber) > 0 && (
                              <span className="rounded-md bg-teal-400/10 px-2 py-1 text-teal-300">Fiber {meal.fiber}g</span>
                            )}
                            {meal.source && (
                              <span className="rounded-md bg-slate-800 px-2 py-1 text-slate-400">{meal.source}</span>
                            )}
                          </div>
                        </div>
                        <button type="button" onClick={() => removeMeal(meal._id)} className="self-end rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-red-400/40 hover:text-red-300 sm:self-center" aria-label={`Delete ${meal.foodName}`}>
                          <Trash2 size={17}/>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500">Nutrition totals are calculated from the food values you enter. They are estimates and are not a substitute for professional dietary advice.</p>
    </div>
  );
}
