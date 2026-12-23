import { foodGroups, searchFoods } from "./foodDatabase";

const STORAGE_KEY = "fittrack_logs_v1";

let activeUser = null;

export function setActiveUser(user) {
  activeUser = user
    ? {
        _id: user._id || user.uid,
        name: user.name || "Member",
        email: user.email || "",
        isAdmin: Boolean(user.isAdmin),
        createdAt: user.createdAt || new Date().toISOString(),
      }
    : null;
}

function createId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function localDateKey(value) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function makeError(message, status = 400) {
  const error = new Error(message);
  error.response = {
    status,
    data: { message },
  };
  return error;
}

function calculateBmi(weightKg, heightCm) {
  const weight = Number(weightKg);
  const heightM = Number(heightCm) / 100;
  if (!Number.isFinite(weight) || !Number.isFinite(heightM) || heightM <= 0) {
    return null;
  }
  return Number((weight / (heightM * heightM)).toFixed(1));
}

function readDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { workouts: [], meals: [], weights: [], goals: [] };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return { workouts: [], meals: [], weights: [], goals: [] };
    }
    return {
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      meals: Array.isArray(parsed.meals) ? parsed.meals : [],
      weights: Array.isArray(parsed.weights) ? parsed.weights : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    };
  } catch {
    return { workouts: [], meals: [], weights: [], goals: [] };
  }
}

function writeDb(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function requireUser() {
  if (!activeUser) {
    throw makeError("Please sign in to continue.", 401);
  }
  return activeUser;
}

function buildAnalytics(db, userId) {
  const dayKeys = [];
  const dayMap = new Map();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = localDateKey(d);
    dayKeys.push(key);
    dayMap.set(key, {
      date: key,
      caloriesConsumed: 0,
      caloriesBurned: 0,
      workoutMinutes: 0,
    });
  }

  const userWorkouts = db.workouts.filter((w) => w.userId === userId);
  const userMeals = db.meals.filter((m) => m.userId === userId);
  const userWeights = db.weights
    .filter((w) => w.userId === userId)
    .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));

  let caloriesConsumed = 0;
  let caloriesBurned = 0;
  let workoutMinutes = 0;
  let workouts = 0;
  const macros = { protein: 0, carbohydrates: 0, fats: 0 };

  for (const meal of userMeals) {
    const key = localDateKey(meal.mealDate || meal.createdAt);
    const bucket = dayMap.get(key);
    if (bucket) {
      const cals = Number(meal.calories) || 0;
      bucket.caloriesConsumed += cals;
      caloriesConsumed += cals;
      macros.protein += Number(meal.protein) || 0;
      macros.carbohydrates += Number(meal.carbohydrates) || 0;
      macros.fats += Number(meal.fats) || 0;
    }
  }

  for (const workout of userWorkouts) {
    const key = localDateKey(workout.workoutDate || workout.createdAt);
    const bucket = dayMap.get(key);
    if (bucket) {
      const burn = Number(workout.caloriesBurned) || 0;
      const mins = Number(workout.durationMinutes) || 0;
      bucket.caloriesBurned += burn;
      bucket.workoutMinutes += mins;
      caloriesBurned += burn;
      workoutMinutes += mins;
      workouts += 1;
    }
  }

  return {
    summary: {
      caloriesConsumed,
      caloriesBurned,
      workoutMinutes,
      workouts,
      macros,
      latestWeight: userWeights[0] || null,
    },
    days: dayKeys.map((key) => dayMap.get(key)),
  };
}

function buildAdminOverview(db, currentUser) {
  const recentWorkouts = [...db.workouts]
    .sort((a, b) => new Date(b.workoutDate || b.createdAt) - new Date(a.workoutDate || a.createdAt))
    .slice(0, 5)
    .map((workout) => ({
      ...workout,
      id: workout._id,
      user: { name: workout.userName || currentUser.name, email: workout.userEmail || currentUser.email },
    }));

  return {
    totals: {
      users: 1,
      newUsersLast7Days: 0,
      workouts: db.workouts.length,
      meals: db.meals.length,
      weightEntries: db.weights.length,
      caloriesBurned: db.workouts.reduce((sum, w) => sum + (Number(w.caloriesBurned) || 0), 0),
      workoutMinutes: db.workouts.reduce((sum, w) => sum + (Number(w.durationMinutes) || 0), 0),
      caloriesLogged: db.meals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0),
    },
    recentUsers: [
      {
        _id: currentUser._id,
        name: currentUser.name,
        email: currentUser.email,
        createdAt: currentUser.createdAt,
      },
    ],
    recentWorkouts,
  };
}

function handleRequest(method, url, payload = {}) {
  const [rawPath, rawQuery = ""] = String(url || "").split("?");
  const cleanUrl = rawPath.replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(rawQuery);

  if (method === "GET" && cleanUrl === "/foods/groups") {
    return { data: { groups: foodGroups } };
  }

  if (method === "GET" && cleanUrl === "/foods") {
    const result = searchFoods({
      query: params.get("q") || params.get("search") || "",
      group: params.get("group") || "All",
      diet: params.get("diet") || "all",
      limit: Number(params.get("limit")) || 50,
    });
    return { data: { foods: result.items, total: result.total } };
  }

  const db = readDb();
  const user = requireUser();

  if (method === "GET" && cleanUrl === "/analytics") {
    return { data: buildAnalytics(db, user._id) };
  }

  if (method === "GET" && cleanUrl === "/admin/overview") {
    if (!user.isAdmin) {
      throw makeError("Admin access is required to view this page.", 403);
    }
    return { data: buildAdminOverview(db, user) };
  }

  if (cleanUrl === "/workouts") {
    if (method === "GET") {
      const workouts = db.workouts
        .filter((w) => w.userId === user._id)
        .sort((a, b) => new Date(b.workoutDate || b.createdAt) - new Date(a.workoutDate || a.createdAt));
      return { data: { workouts } };
    }
    if (method === "POST") {
      const workout = {
        _id: createId("wk"),
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        workoutName: String(payload.workoutName || "").trim(),
        exerciseType: payload.exerciseType || "Strength",
        durationMinutes: Number(payload.durationMinutes) || 0,
        caloriesBurned: Number(payload.caloriesBurned) || 0,
        workoutDate: payload.workoutDate || new Date().toISOString(),
        exercises: Array.isArray(payload.exercises) ? payload.exercises : [],
        createdAt: new Date().toISOString(),
      };
      db.workouts.unshift(workout);
      writeDb(db);
      return { data: { workout } };
    }
  }

  if (cleanUrl.startsWith("/workouts/")) {
    const id = cleanUrl.slice("/workouts/".length);
    const index = db.workouts.findIndex((w) => w._id === id && w.userId === user._id);
    if (index === -1) throw makeError("Workout not found.", 404);
    if (method === "PUT") {
      db.workouts[index] = {
        ...db.workouts[index],
        workoutName: String(payload.workoutName ?? db.workouts[index].workoutName).trim(),
        exerciseType: payload.exerciseType ?? db.workouts[index].exerciseType,
        durationMinutes: Number(payload.durationMinutes ?? db.workouts[index].durationMinutes) || 0,
        caloriesBurned: Number(payload.caloriesBurned ?? db.workouts[index].caloriesBurned) || 0,
        workoutDate: payload.workoutDate ?? db.workouts[index].workoutDate,
        exercises: Array.isArray(payload.exercises) ? payload.exercises : db.workouts[index].exercises,
      };
      writeDb(db);
      return { data: { workout: db.workouts[index] } };
    }
    if (method === "DELETE") {
      db.workouts.splice(index, 1);
      writeDb(db);
      return { data: { ok: true } };
    }
  }

  if (cleanUrl === "/meals") {
    if (method === "GET") {
      const meals = db.meals
        .filter((m) => m.userId === user._id)
        .sort((a, b) => new Date(b.mealDate || b.createdAt) - new Date(a.mealDate || a.createdAt));
      return { data: { meals } };
    }
    if (method === "POST") {
      const meal = {
        _id: createId("ml"),
        userId: user._id,
        foodName: String(payload.foodName || "").trim(),
        quantity: Number(payload.quantity) || 1,
        calories: Number(payload.calories) || 0,
        protein: Number(payload.protein) || 0,
        carbohydrates: Number(payload.carbohydrates) || 0,
        fats: Number(payload.fats) || 0,
        fiber: payload.fiber !== undefined ? Number(payload.fiber) || 0 : undefined,
        foodCode: payload.foodCode || undefined,
        source: payload.source || undefined,
        mealType: payload.mealType || "Breakfast",
        mealDate: payload.mealDate || new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      db.meals.unshift(meal);
      writeDb(db);
      return { data: { meal } };
    }
  }

  if (cleanUrl.startsWith("/meals/")) {
    const id = cleanUrl.slice("/meals/".length);
    const index = db.meals.findIndex((m) => m._id === id && m.userId === user._id);
    if (index === -1) throw makeError("Meal entry not found.", 404);
    if (method === "DELETE") {
      db.meals.splice(index, 1);
      writeDb(db);
      return { data: { ok: true } };
    }
  }

  if (cleanUrl === "/weight") {
    if (method === "GET") {
      const records = db.weights
        .filter((w) => w.userId === user._id)
        .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));
      return { data: { records } };
    }
    if (method === "POST") {
      const weightKg = Number(payload.weightKg);
      const heightCm = Number(payload.heightCm);
      const record = {
        _id: createId("wt"),
        userId: user._id,
        weightKg,
        heightCm,
        bmi: calculateBmi(weightKg, heightCm),
        recordedAt: payload.recordedAt || new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      db.weights.unshift(record);
      writeDb(db);
      return { data: { record } };
    }
  }

  if (cleanUrl.startsWith("/weight/")) {
    const id = cleanUrl.slice("/weight/".length);
    const index = db.weights.findIndex((w) => w._id === id && w.userId === user._id);
    if (index === -1) throw makeError("Weight record not found.", 404);
    if (method === "DELETE") {
      db.weights.splice(index, 1);
      writeDb(db);
      return { data: { ok: true } };
    }
  }

  if (cleanUrl === "/goals") {
    if (method === "GET") {
      const goals = db.goals
        .filter((g) => g.userId === user._id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return { data: { goals } };
    }
    if (method === "POST") {
      const goal = {
        _id: createId("gl"),
        userId: user._id,
        title: String(payload.title || "").trim(),
        category: payload.category || "Workout",
        targetValue: Number(payload.targetValue) || 0,
        currentValue: Number(payload.currentValue) || 0,
        unit: payload.unit || "sessions",
        startDate: payload.startDate ? new Date(payload.startDate).toISOString() : new Date().toISOString(),
        targetDate: payload.targetDate ? new Date(payload.targetDate).toISOString() : new Date().toISOString(),
        notes: String(payload.notes || "").trim(),
        createdAt: new Date().toISOString(),
      };
      db.goals.unshift(goal);
      writeDb(db);
      return { data: { goal } };
    }
  }

  if (cleanUrl.startsWith("/goals/")) {
    const id = cleanUrl.slice("/goals/".length);
    const index = db.goals.findIndex((g) => g._id === id && g.userId === user._id);
    if (index === -1) throw makeError("Goal not found.", 404);
    if (method === "PUT") {
      db.goals[index] = {
        ...db.goals[index],
        ...payload,
        currentValue:
          payload.currentValue !== undefined ? Number(payload.currentValue) : db.goals[index].currentValue,
        targetValue:
          payload.targetValue !== undefined ? Number(payload.targetValue) : db.goals[index].targetValue,
      };
      writeDb(db);
      return { data: { goal: db.goals[index] } };
    }
    if (method === "DELETE") {
      db.goals.splice(index, 1);
      writeDb(db);
      return { data: { ok: true } };
    }
  }

  throw makeError(`Unsupported API route: ${method} ${cleanUrl}`, 404);
}

const api = {
  get: async (url) => handleRequest("GET", url),
  post: async (url, data) => handleRequest("POST", url, data),
  put: async (url, data) => handleRequest("PUT", url, data),
  delete: async (url) => handleRequest("DELETE", url),
};

export default api;
