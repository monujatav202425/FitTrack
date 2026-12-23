import indianFoodsData from "../data/indianFoods.json";

export const indianFoods = indianFoodsData;

export const foodGroups = Array.from(
  new Set(indianFoodsData.map((item) => item.group))
).sort((a, b) => a.localeCompare(b));

export const dietOptions = [
  { value: "all", label: "All" },
  { value: "veg", label: "Veg" },
  { value: "egg", label: "Egg" },
  { value: "fish", label: "Fish" },
  { value: "nonveg", label: "Non-veg" },
];

export const popularFoodCodes = [
  "A019", // Wheat flour, atta
  "A015", // Rice, raw, milled
  "A010", // Ragi
  "B010", // Green gram, dal
  "B001", // Bengal gram, dal
  "C033", // Spinach
  "L003", // Paneer
  "L002", // Milk, whole, Cow
  "M004", // Egg, poultry, whole, boiled
  "N003", // Chicken, poultry, breast, skinless
  "E009", // Banana, ripe, montham
  "H001", // Almond
];

export const popularFoods = popularFoodCodes
  .map((code) => indianFoodsData.find((item) => item.code === code))
  .filter(Boolean);

function round(value, decimals = 1) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const factor = 10 ** decimals;
  return Math.round(num * factor) / factor;
}

export function searchFoods({ query = "", group = "All", diet = "all", limit = 30 } = {}) {
  const normalizedQuery = String(query || "").trim().toLowerCase();

  let matches = indianFoodsData.filter((item) => {
    if (group && group !== "All" && item.group !== group) return false;
    if (diet && diet !== "all" && item.diet !== diet) return false;
    if (!normalizedQuery) return true;

    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.code.toLowerCase().includes(normalizedQuery) ||
      item.group.toLowerCase().includes(normalizedQuery) ||
      (item.hindi && item.hindi.toLowerCase().includes(normalizedQuery)) ||
      (item.lang && item.lang.toLowerCase().includes(normalizedQuery)) ||
      (item.scie && item.scie.toLowerCase().includes(normalizedQuery))
    );
  });

  if (normalizedQuery) {
    const score = (item) => {
      const name = item.name.toLowerCase();
      const hindi = (item.hindi || "").toLowerCase();
      if (name === normalizedQuery || hindi === normalizedQuery) return 0;
      if (name.startsWith(normalizedQuery) || hindi.startsWith(normalizedQuery)) return 1;
      if (name.includes(normalizedQuery)) return 2;
      if (hindi.includes(normalizedQuery)) return 3;
      if (item.code.toLowerCase() === normalizedQuery) return 4;
      return 5;
    };

    matches = [...matches].sort((a, b) => {
      const diff = score(a) - score(b);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });
  } else {
    matches = [...matches].sort((a, b) => a.name.localeCompare(b.name));
  }

  return {
    total: matches.length,
    items: limit > 0 ? matches.slice(0, limit) : matches,
  };
}

export function scaleFoodNutrition(food, grams = 100) {
  const safeGrams = Math.max(0, Number(grams) || 0);
  const factor = safeGrams / 100;

  return {
    grams: safeGrams,
    calories: round(food.calories * factor, 1),
    protein: round(food.protein * factor, 1),
    carbohydrates: round(food.carbs * factor, 1),
    fats: round(food.fats * factor, 1),
    fiber: round(food.fiber * factor, 1),
    sugar: round(food.sugar * factor, 1),
    calcium: round(food.calcium * factor, 1),
    iron: round(food.iron * factor, 2),
    magnesium: round(food.magnesium * factor, 1),
    potassium: round(food.potassium * factor, 1),
    sodium: round(food.sodium * factor, 1),
    zinc: round(food.zinc * factor, 2),
    vitaminC: round(food.vitaminC * factor, 1),
  };
}

export function getDietBadgeStyle(diet) {
  switch (diet) {
    case "veg":
      return { label: "Veg", className: "bg-emerald-400/10 text-emerald-300 border-emerald-400/20" };
    case "egg":
      return { label: "Egg", className: "bg-amber-400/10 text-amber-300 border-amber-400/20" };
    case "fish":
      return { label: "Fish", className: "bg-sky-400/10 text-sky-300 border-sky-400/20" };
    case "nonveg":
      return { label: "Non-veg", className: "bg-rose-400/10 text-rose-300 border-rose-400/20" };
    default:
      return { label: diet || "Food", className: "bg-slate-700/60 text-slate-300 border-slate-600" };
  }
}
