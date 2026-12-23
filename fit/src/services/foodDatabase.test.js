import {
  foodGroups,
  indianFoods,
  scaleFoodNutrition,
  searchFoods,
} from "./foodDatabase";

describe("IFCT 2017 Indian food database", () => {
  test("loads all 542 foods across 20 food groups with valid positive calories", () => {
    expect(indianFoods).toHaveLength(542);
    expect(foodGroups).toHaveLength(20);
    expect(indianFoods.every((food) => food.calories > 0)).toBe(true);
  });

  test("searches foods by English name and regional/Hindi name", () => {
    const bhindiResults = searchFoods({ query: "bhindi", limit: 10 });
    expect(bhindiResults.items.some((item) => item.name === "Ladies finger")).toBe(true);

    const paneerResults = searchFoods({ query: "paneer", diet: "veg", limit: 10 });
    expect(paneerResults.items.some((item) => item.code === "L003")).toBe(true);
  });

  test("scales nutrition values accurately for custom gram servings", () => {
    const ragi = indianFoods.find((item) => item.code === "A010");
    const scaled = scaleFoodNutrition(ragi, 50);
    expect(scaled.grams).toBe(50);
    expect(scaled.calories).toBe(Math.round((ragi.calories / 2) * 10) / 10);
    expect(scaled.protein).toBe(Math.round((ragi.protein / 2) * 10) / 10);
  });

  test("fixes missing oil calories and N001 chicken leg typo", () => {
    const ghee = indianFoods.find((item) => item.code === "T013");
    expect(ghee.calories).toBeGreaterThan(880);
    expect(ghee.calories).toBeLessThan(910);

    const chickenLeg = indianFoods.find((item) => item.code === "N001");
    expect(chickenLeg.calories).toBeCloseTo(190.8, 0);
  });
});
