import { useMemo, useState } from "react";
import {
  Database,
  Search,
  Plus,
  ArrowDownToLine,
  X,
  Leaf,
  Info,
  Sparkles,
} from "lucide-react";
import {
  dietOptions,
  foodGroups,
  getDietBadgeStyle,
  indianFoods,
  popularFoods,
  scaleFoodNutrition,
  searchFoods,
} from "../services/foodDatabase";

const servingPresets = [50, 100, 150, 200, 250];
const PAGE_SIZE = 18;

export default function IndianFoodPicker({
  mealType = "Breakfast",
  mealTypes = ["Breakfast", "Lunch", "Dinner", "Snack"],
  onMealTypeChange,
  onUseInForm,
  onQuickAdd,
  saving,
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const [diet, setDiet] = useState("all");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [selectedFood, setSelectedFood] = useState(null);
  const [grams, setGrams] = useState("100");
  const [showAll, setShowAll] = useState(false);

  const isFiltering = Boolean(query.trim()) || group !== "All" || diet !== "all" || showAll;

  const { total, items } = useMemo(
    () =>
      searchFoods({
        query,
        group,
        diet,
        limit: isFiltering ? visibleLimit : 0,
      }),
    [query, group, diet, visibleLimit, isFiltering]
  );

  const scaled = useMemo(
    () => (selectedFood ? scaleFoodNutrition(selectedFood, grams) : null),
    [selectedFood, grams]
  );

  function selectFood(food) {
    setSelectedFood(food);
    setGrams("100");
  }

  function resetFilters() {
    setQuery("");
    setGroup("All");
    setDiet("all");
    setShowAll(false);
    setVisibleLimit(PAGE_SIZE);
  }

  function buildSelectionPayload() {
    if (!selectedFood || !scaled) return null;
    const safeGrams = Math.max(1, Number(scaled.grams) || 100);
    return {
      food: selectedFood,
      grams: safeGrams,
      foodName: `${selectedFood.name} (${safeGrams}g)`,
      quantity: "1",
      calories: String(Math.round(scaled.calories)),
      protein: String(scaled.protein),
      carbohydrates: String(scaled.carbohydrates),
      fats: String(scaled.fats),
      fiber: scaled.fiber,
      foodCode: selectedFood.code,
      source: "IFCT 2017",
    };
  }

  function handleUseInForm() {
    const payload = buildSelectionPayload();
    if (!payload) return;
    onUseInForm(payload);
  }

  async function handleQuickAdd() {
    const payload = buildSelectionPayload();
    if (!payload) return;
    await onQuickAdd(payload);
  }

  return (
    <section className="panel p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-emerald-400/10 p-2.5 text-emerald-300">
            <Database size={20} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-white">Indian Food Database</h2>
              <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                IFCT 2017 · {indianFoods.length} foods
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Search by English or regional/Hindi name (e.g. bajra, ragi, bhindi, kela, anda, paneer) — values per 100 g edible portion.
            </p>
          </div>
        </div>
        {isFiltering && (
          <button
            type="button"
            onClick={resetFilters}
            className="btn-secondary inline-flex shrink-0 items-center justify-center gap-1.5 py-1.5 text-xs"
          >
            <X size={14} /> Clear filters
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            aria-label="Search Indian food database"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            placeholder="Search Indian foods (e.g. dal, rice, spinach, ragi, chicken)..."
            className="pl-10 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear food search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:text-white"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <select
          aria-label="Filter Indian food group"
          value={group}
          onChange={(e) => {
            setGroup(e.target.value);
            setVisibleLimit(PAGE_SIZE);
          }}
        >
          <option value="All">All food groups ({foodGroups.length})</option>
          {foodGroups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {dietOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              setDiet(option.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              diet === option.value
                ? "bg-emerald-400 text-slate-950"
                : "border border-slate-700 bg-slate-900/50 text-slate-400 hover:border-slate-600 hover:text-slate-200"
            }`}
          >
            {option.label}
          </button>
        ))}

        {!isFiltering && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="ml-auto text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
          >
            Browse all {indianFoods.length} foods →
          </button>
        )}
      </div>

      {!isFiltering && (
        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Sparkles size={13} className="text-emerald-300" /> Quick picks (popular staples)
          </p>
          <div className="flex flex-wrap gap-2">
            {popularFoods.map((food) => {
              const isSelected = selectedFood?.code === food.code;
              return (
                <button
                  key={food.code}
                  type="button"
                  onClick={() => selectFood(food)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    isSelected
                      ? "border-emerald-400 bg-emerald-400/15 text-emerald-200"
                      : "border-slate-700/80 bg-slate-900/60 text-slate-300 hover:border-slate-600 hover:bg-slate-800"
                  }`}
                >
                  <span>{food.name}</span>
                  <span className="text-[11px] text-slate-500">{Math.round(food.calories)} kcal</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedFood && scaled && (
        <div className="mt-5 rounded-2xl border border-emerald-400/25 bg-slate-950/70 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-white">{selectedFood.name}</h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                    getDietBadgeStyle(selectedFood.diet).className
                  }`}
                >
                  {selectedFood.diet === "veg" && <Leaf size={11} />}
                  {getDietBadgeStyle(selectedFood.diet).label}
                </span>
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                  {selectedFood.code}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {selectedFood.group}
                {selectedFood.hindi ? ` · Hindi: ${selectedFood.hindi}` : ""}
                {selectedFood.scie ? ` · ${selectedFood.scie}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFood(null)}
              aria-label="Close selected food details"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                Serving (g)
                <input
                  type="number"
                  min="1"
                  max="5000"
                  step="1"
                  aria-label="Serving size in grams"
                  value={grams}
                  onChange={(e) => setGrams(e.target.value)}
                  className="w-24 py-1.5"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {servingPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGrams(String(preset))}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      Number(grams) === preset
                        ? "bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/40"
                        : "bg-slate-800/80 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {preset}g
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onMealTypeChange && (
                <select
                  aria-label="Meal category for quick add"
                  value={mealType}
                  onChange={(e) => onMealTypeChange(e.target.value)}
                  className="w-32 py-2 text-xs"
                >
                  {mealTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={handleUseInForm}
                className="btn-secondary inline-flex items-center gap-1.5 py-2 text-xs"
              >
                <ArrowDownToLine size={14} /> Use in form
              </button>
              <button
                type="button"
                disabled={saving || Number(grams) <= 0}
                onClick={handleQuickAdd}
                className="btn inline-flex items-center gap-1.5 py-2 text-xs"
              >
                <Plus size={14} /> Quick add to {mealType}
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] text-slate-400">Calories</p>
              <p className="mt-1 text-lg font-bold text-emerald-300">
                {Math.round(scaled.calories)} <span className="text-xs font-normal text-slate-500">kcal</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] text-slate-400">Protein</p>
              <p className="mt-1 text-lg font-bold text-blue-300">
                {scaled.protein} <span className="text-xs font-normal text-slate-500">g</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] text-slate-400">Carbs</p>
              <p className="mt-1 text-lg font-bold text-amber-300">
                {scaled.carbohydrates} <span className="text-xs font-normal text-slate-500">g</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] text-slate-400">Fats</p>
              <p className="mt-1 text-lg font-bold text-rose-300">
                {scaled.fats} <span className="text-xs font-normal text-slate-500">g</span>
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 sm:col-span-1">
              <p className="text-[11px] text-slate-400">Fiber</p>
              <p className="mt-1 text-lg font-bold text-teal-300">
                {scaled.fiber} <span className="text-xs font-normal text-slate-500">g</span>
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-slate-400">
            <span>Calcium: <strong className="text-slate-200">{scaled.calcium} mg</strong></span>
            <span>Iron: <strong className="text-slate-200">{scaled.iron} mg</strong></span>
            <span>Potassium: <strong className="text-slate-200">{scaled.potassium} mg</strong></span>
            <span>Sodium: <strong className="text-slate-200">{scaled.sodium} mg</strong></span>
            <span>Magnesium: <strong className="text-slate-200">{scaled.magnesium} mg</strong></span>
            <span>Zinc: <strong className="text-slate-200">{scaled.zinc} mg</strong></span>
            <span>Vitamin C: <strong className="text-slate-200">{scaled.vitaminC} mg</strong></span>
            {scaled.sugar > 0 && (
              <span>Free sugar: <strong className="text-slate-200">{scaled.sugar} g</strong></span>
            )}
          </div>
        </div>
      )}

      {isFiltering && (
        <div className="mt-4">
          <div className="mb-2.5 flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing <strong className="text-white">{items.length}</strong> of{" "}
              <strong className="text-white">{total}</strong> matching food{total === 1 ? "" : "s"}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
              No Indian foods matched your search. Try another English or Hindi name, or clear your filters.
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((food) => {
                const badge = getDietBadgeStyle(food.diet);
                const isSelected = selectedFood?.code === food.code;
                return (
                  <button
                    key={food.code}
                    type="button"
                    onClick={() => selectFood(food)}
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-emerald-400 bg-emerald-400/10"
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-800/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold leading-snug text-white">{food.name}</p>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-slate-500">
                      {food.hindi ? `${food.hindi} · ` : ""}
                      {food.group}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                      <span className="font-semibold text-emerald-300">{Math.round(food.calories)} kcal</span>
                      <span className="text-blue-300">P {food.protein}g</span>
                      <span className="text-amber-300">C {food.carbs}g</span>
                      <span className="text-rose-300">F {food.fats}g</span>
                      <span className="ml-auto text-slate-500">/ 100g</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {total > items.length && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="btn-secondary text-xs"
              >
                Show more ({total - items.length} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      <p className="mt-4 flex items-start gap-1.5 text-[11px] text-slate-500">
        <Info size={13} className="mt-0.5 shrink-0" />
        Source: Indian Food Composition Tables 2017 (National Institute of Nutrition, Hyderabad). All raw values are per 100 g edible portion.
      </p>
    </section>
  );
}
