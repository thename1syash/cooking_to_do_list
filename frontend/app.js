let mealData = { breakfast: [], lunch: [], dinner: [] };
let substitutionData = {};

const state = {
  activeMealType: "breakfast",
  selectedMeals: {
    breakfast: null,
    lunch: null,
    dinner: null,
  },
  mealPreferences: {
    breakfast: ["vegetarian"],
    lunch: ["vegetarian"],
    dinner: ["vegetarian"],
  },
};

const mealTypes = ["breakfast", "lunch", "dinner"];
const mealTypeTitles = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

const categoryOrder = [
  "Proteins",
  "Vegetables",
  "Grains",
  "Dairy",
  "Fruits",
  "Spices & Condiments",
  "Other",
];

const elements = {
  mealSearch: document.getElementById("mealSearch"),
  mealSuggestions: document.getElementById("mealSuggestions"),
  mealTypeLabel: document.getElementById("mealTypeLabel"),
  mealWizardTitle: document.getElementById("mealWizardTitle"),
  mealNameInput: document.getElementById("mealNameInput"),
  servingsInput: document.getElementById("servingsInput"),
  timeInput: document.getElementById("timeInput"),
  budgetTierInput: document.getElementById("budgetTierInput"),
  dietaryChips: document.getElementById("dietaryChips"),
  checkBudgetButton: document.getElementById("checkBudgetButton"),
  budgetInput: document.getElementById("budget-input"),
  budgetStatusBadge: document.getElementById("budgetStatusBadge"),
  budgetSummary: document.getElementById("budgetSummary"),
  todoList: document.getElementById("todoList"),
  groceryList: document.getElementById("groceryList"),
  subIngredientInput: document.getElementById("subIngredientInput"),
  ownedItemsInput: document.getElementById("ownedItemsInput"),
  suggestSubButton: document.getElementById("suggestSubButton"),
  substitutionResult: document.getElementById("substitutionResult"),
  budgetRecommendation: document.getElementById("budgetRecommendation"),
  mealOptionTemplate: document.getElementById("mealOptionTemplate"),
  ingredientOptions: document.getElementById("ingredientOptions"),
  stepButtons: document.querySelectorAll("[data-step]"),
  previousStepButton: document.getElementById("previous-step"),
  nextStepButton: document.getElementById("next-step"),
  resetButton: document.getElementById("reset-app"),
  stepCounter: document.getElementById("step-counter"),
  mealMessage: document.getElementById("mealMessage"),
};

init().catch((error) => {
  console.error(error);
  renderMessage(
    elements.todoList,
    "Could not load data. Check that you are serving the app through a local web server.",
  );
});

async function init() {
  const [mealsResponse, substitutionsResponse] = await Promise.all([
    fetch("../data/mealDatabase.json"),
    fetch("../data/substitutionDatabase.json"),
  ]);

  mealData = await mealsResponse.json();
  substitutionData = await substitutionsResponse.json();

  populateIngredientOptions();
  bindEvents();
  updateWizardForMealType(state.activeMealType);
  renderAll();
}

function bindEvents() {
  elements.stepButtons.forEach((button) => {
    button.addEventListener("click", () => switchMealType(button.dataset.step));
  });

  elements.mealSearch.addEventListener("input", renderMealSuggestions);

  elements.servingsInput.addEventListener("input", syncMealFormToState);
  elements.timeInput.addEventListener("change", syncMealFormToState);
  elements.budgetTierInput.addEventListener("change", syncMealFormToState);
  elements.dietaryChips.addEventListener("change", syncMealFormToState);
  elements.budgetInput.addEventListener("input", renderAll);
  elements.ownedItemsInput.addEventListener("input", renderAll);
  elements.subIngredientInput.addEventListener("input", renderAll);

  elements.checkBudgetButton.addEventListener("click", renderBudgetInsights);
  elements.previousStepButton.addEventListener("click", moveToPreviousMealType);
  elements.nextStepButton.addEventListener("click", moveToNextMealType);
  elements.resetButton.addEventListener("click", resetPlan);
  elements.suggestSubButton.addEventListener(
    "click",
    renderSubstitutionInsights,
  );
}

function switchMealType(mealType) {
  state.activeMealType = mealType;
  updateWizardForMealType(mealType);
  renderMealSuggestions();
  syncFormWithSelectedMeal();
  renderAll();
}

function updateWizardForMealType(mealType) {
  elements.mealTypeLabel.textContent = mealTypeTitles[mealType];
  elements.mealWizardTitle.textContent = `Choose a ${mealTypeTitles[mealType].toLowerCase()}`;
  const index = mealTypes.indexOf(mealType);
  elements.stepCounter.textContent = `Step ${index + 1} of 3`;

  elements.stepButtons.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.step === mealType);
  });
}

function syncFormWithSelectedMeal() {
  const meal = state.selectedMeals[state.activeMealType];
  if (!meal) {
    elements.mealNameInput.value = "";
    elements.servingsInput.value = 2;
    elements.timeInput.value = "30";
    elements.budgetTierInput.value = "medium";
    setDietaryChips([]);
    return;
  }

  elements.mealNameInput.value = meal.name;
  elements.servingsInput.value = meal.servings;
  elements.timeInput.value = String(meal.timeAvailable);
  elements.budgetTierInput.value = meal.budgetTier;
  setDietaryChips(meal.dietaryPreferences);
}

function setDietaryChips(preferences) {
  const checkboxes = elements.dietaryChips.querySelectorAll(
    'input[type="checkbox"]',
  );
  checkboxes.forEach((checkbox) => {
    checkbox.checked = preferences.includes(checkbox.value);
  });
}

function syncMealFormToState() {
  const selectedPreferences = Array.from(
    elements.dietaryChips.querySelectorAll('input[type="checkbox"]'),
  )
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);

  state.mealPreferences[state.activeMealType] = selectedPreferences;

  const meal =
    state.selectedMeals[state.activeMealType] ||
    createBlankMeal(state.activeMealType);
  meal.name = elements.mealNameInput.value.trim();
  meal.servings = clampNumber(elements.servingsInput.value, 1, 10, 2);
  meal.timeAvailable = Number(elements.timeInput.value);
  meal.budgetTier = elements.budgetTierInput.value;
  meal.dietaryPreferences = selectedPreferences;
  meal.source = meal.source || "custom";

  state.selectedMeals[state.activeMealType] = meal;
  renderAll();
}

function createBlankMeal(type) {
  return {
    type,
    name: "",
    servings: 2,
    dietaryPreferences: [],
    timeAvailable: 30,
    budgetTier: "medium",
    source: "custom",
    ingredients: [],
  };
}

function populateIngredientOptions() {
  const ingredients = new Set();
  Object.values(mealData).forEach((meals) => {
    meals.forEach((meal) => {
      meal.ingredients.forEach((ingredient) =>
        ingredients.add(ingredient.name),
      );
    });
  });

  Object.keys(substitutionData).forEach((key) => ingredients.add(key));
  Array.from(ingredients)
    .sort()
    .forEach((ingredient) => {
      const option = document.createElement("option");
      option.value = ingredient;
      elements.ingredientOptions.appendChild(option);
    });
}

function renderMealSuggestions() {
  const searchTerm = elements.mealSearch.value.trim().toLowerCase();
  const selectedPreferences = getSelectedPreferencesForActiveMeal();
  const availableTime = Number(elements.timeInput.value || 30);
  const budgetTier = elements.budgetTierInput.value;
  const meals = mealData[state.activeMealType] || [];

  const filteredMeals = meals
    .filter((meal) => matchesSearch(meal, searchTerm))
    .filter((meal) => matchesDietaryPreferences(meal, selectedPreferences))
    .filter((meal) => meal.cookingTime <= availableTime || availableTime === 60)
    .filter((meal) => budgetRank(meal.budgetTier) <= budgetRank(budgetTier))
    .slice(0, 5);

  elements.mealSuggestions.innerHTML = "";

  filteredMeals.forEach((meal) => {
    const option =
      elements.mealOptionTemplate.content.firstElementChild.cloneNode(true);
    option.querySelector(".meal-option__name").textContent = meal.name;
    option.querySelector(".meal-option__cost").textContent =
      `₹${meal.estimatedCost}`;
    option.querySelector(".meal-option__meta").textContent =
      `${meal.cookingTime} min • ${meal.calories} cal`;
    option.querySelector(".meal-option__tags").innerHTML = meal.dietaryTags
      .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
      .join(" ");
    option.classList.toggle(
      "is-selected",
      state.selectedMeals[state.activeMealType]?.name === meal.name,
    );
    option.addEventListener("click", () => selectMeal(meal));
    elements.mealSuggestions.appendChild(option);
  });

  if (!filteredMeals.length) {
    renderMessage(
      elements.mealSuggestions,
      "No meals match the current filters. Try loosening time, budget, or search terms.",
    );
  }
}

function selectMeal(meal) {
  state.selectedMeals[state.activeMealType] = {
    type: state.activeMealType,
    name: meal.name,
    servings: clampNumber(elements.servingsInput.value, 1, 10, 2),
    dietaryPreferences: getSelectedPreferencesForActiveMeal(),
    timeAvailable: meal.cookingTime,
    budgetTier: meal.budgetTier,
    source: "database",
    ingredients: meal.ingredients,
  };

  syncFormWithSelectedMeal();
  renderAll();
}

function getSelectedPreferencesForActiveMeal() {
  return Array.from(
    elements.dietaryChips.querySelectorAll('input[type="checkbox"]'),
  )
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);
}

function matchesSearch(meal, searchTerm) {
  if (!searchTerm) {
    return true;
  }

  const searchableText = [
    meal.name,
    ...meal.ingredients.map((ingredient) => ingredient.name),
  ]
    .join(" ")
    .toLowerCase();
  return searchableText.includes(searchTerm);
}

function matchesDietaryPreferences(meal, preferences) {
  if (!preferences.length) {
    return true;
  }

  return preferences.every((preference) =>
    meal.dietaryTags.includes(preference),
  );
}

function budgetRank(budgetTier) {
  return { low: 1, medium: 2, high: 3 }[budgetTier] || 2;
}

function saveCurrentMeal() {
  const meal = state.selectedMeals[state.activeMealType];
  if (!meal || !meal.name.trim()) {
    updateMealMessage("Choose or type a meal name before adding it.", true);
    return;
  }

  if (meal.servings < 1 || meal.servings > 10) {
    updateMealMessage("Servings must be between 1 and 10.", true);
    return;
  }

  updateMealMessage(`${mealTypeTitles[meal.type]} added to your plan.`);
  renderAll();
}

function moveToPreviousMealType() {
  const currentIndex = mealTypes.indexOf(state.activeMealType);
  const previousIndex = Math.max(currentIndex - 1, 0);
  switchMealType(mealTypes[previousIndex]);
}

function moveToNextMealType() {
  const currentIndex = mealTypes.indexOf(state.activeMealType);
  const nextIndex = Math.min(currentIndex + 1, mealTypes.length - 1);
  switchMealType(mealTypes[nextIndex]);
}

function resetPlan() {
  state.activeMealType = "breakfast";
  state.selectedMeals = {
    breakfast: null,
    lunch: null,
    dinner: null,
  };
  elements.budgetInput.value = 300;
  elements.ownedItemsInput.value = "";
  elements.subIngredientInput.value = "";
  elements.mealSearch.value = "";
  updateWizardForMealType(state.activeMealType);
  syncFormWithSelectedMeal();
  updateMealMessage("Plan reset.");
  renderAll();
}

function clearCurrentMeal() {
  state.selectedMeals[state.activeMealType] = null;
  syncFormWithSelectedMeal();
  renderAll();
}

function renderAll() {
  renderMealSuggestions();
  renderTodoList();
  renderGroceryList();
  renderBudgetInsights();
  renderSubstitutionInsights();
}

function updateMealMessage(message, isError = false) {
  if (!elements.mealMessage) {
    return;
  }
  elements.mealMessage.textContent = message;
  elements.mealMessage.dataset.state = isError ? "error" : "success";
}

function getSelectedMeals() {
  return mealTypes
    .map((mealType) => state.selectedMeals[mealType])
    .filter(Boolean)
    .filter((meal) => meal.name && meal.ingredients && meal.ingredients.length);
}

function renderTodoList() {
  const selectedMeals = getSelectedMeals();
  if (!selectedMeals.length) {
    renderMessage(
      elements.todoList,
      "No meals selected yet. Pick breakfast, lunch, and dinner to build your cooking to-do list.",
    );
    return;
  }

  elements.todoList.innerHTML = "";

  selectedMeals.forEach((meal) => {
    const card = document.createElement("article");
    card.className = "todo-card";
    card.innerHTML = `
            <h4>${escapeHtml(meal.type.toUpperCase())}: ${escapeHtml(meal.name)}</h4>
            <p class="result-item">${meal.cookingTime} min • ${meal.servings} servings • ₹${meal.estimatedCost || estimateMealCost(meal)}</p>
            <ul class="todo-ingredients">
                ${meal.ingredients.map((ingredient) => `<li>${escapeHtml(formatIngredient(ingredient, meal.servings))}</li>`).join("")}
            </ul>
        `;
    elements.todoList.appendChild(card);
  });
}

function renderGroceryList() {
  const selectedMeals = getSelectedMeals();
  if (!selectedMeals.length) {
    renderMessage(
      elements.groceryList,
      "Your grocery list will appear here after you pick meals.",
    );
    return;
  }

  const alreadyOwned = new Set(
    parseCommaSeparatedInput(elements.ownedItemsInput.value),
  );
  const groceryMap = new Map();

  selectedMeals.forEach((meal) => {
    meal.ingredients.forEach((ingredient) => {
      if (alreadyOwned.has(ingredient.name.toLowerCase())) {
        return;
      }

      const key = ingredient.name.toLowerCase();
      const quantity = multiplyQuantity(ingredient.quantity, meal.servings);
      const existing = groceryMap.get(key);
      const estimatedCost = ingredient.cost * meal.servings;

      if (existing) {
        existing.quantity = addQuantities(existing.quantity, quantity);
        existing.estimatedCost += estimatedCost;
        existing.sources.push(meal.name);
      } else {
        groceryMap.set(key, {
          name: ingredient.name,
          quantity,
          category: ingredient.category,
          estimatedCost,
          sources: [meal.name],
        });
      }
    });
  });

  const grouped = groupByCategory(Array.from(groceryMap.values()));
  elements.groceryList.innerHTML = "";

  if (!Object.keys(grouped).length) {
    renderMessage(
      elements.groceryList,
      "All ingredients are already in your pantry based on the items you marked as owned.",
    );
    return;
  }

  categoryOrder.forEach((category) => {
    if (!grouped[category]) {
      return;
    }

    const categoryCard = document.createElement("article");
    categoryCard.className = "grocery-category";
    const itemsHtml = grouped[category]
      .map((item) => {
        const expensive =
          item.estimatedCost > Number(elements.budgetInput.value || 0) * 0.2;
        return `<li>${escapeHtml(item.quantity)} ${escapeHtml(item.name)} - ₹${item.estimatedCost}${expensive ? " (expensive)" : ""}</li>`;
      })
      .join("");

    categoryCard.innerHTML = `
            <h4>${escapeHtml(category)}</h4>
            <ul class="grocery-list">${itemsHtml}</ul>
        `;
    elements.groceryList.appendChild(categoryCard);
  });
}

function renderBudgetInsights() {
  const budget = clampNumber(elements.budgetInput.value, 1, 100000, 350);
  const selectedMeals = getSelectedMeals();

  if (!selectedMeals.length) {
    updateBudgetUi(
      0,
      budget,
      "neutral",
      "Select meals to calculate budget feasibility.",
    );
    renderMessage(
      elements.budgetRecommendation,
      "Choose breakfast, lunch, and dinner to see savings, overages, and recommendations.",
    );
    return;
  }

  const mealCosts = selectedMeals.map((meal) => ({
    meal,
    cost: estimateMealCost(meal),
  }));
  const totalCost = mealCosts.reduce((sum, item) => sum + item.cost, 0);
  const totalServings = selectedMeals.reduce(
    (sum, meal) => sum + meal.servings,
    0,
  );
  const perServing = totalServings ? totalCost / totalServings : 0;
  const gap = budget - totalCost;

  let status = "success";
  let message = `On budget. You are saving ₹${Math.max(0, gap).toFixed(0)}.`;

  if (totalCost > budget * 1.1) {
    status = "danger";
    message = `Over budget by ₹${Math.abs(gap).toFixed(0)}. Consider substitutions or fewer servings.`;
  } else if (totalCost > budget * 0.9) {
    status = "warning";
    message = `Close to budget. You have only ₹${Math.max(0, gap).toFixed(0)} remaining.`;
  }

  updateBudgetUi(totalCost, budget, status, message, perServing, gap);

  const expensiveIngredients = getSelectedMeals()
    .flatMap((meal) =>
      meal.ingredients.map((ingredient) => ({
        meal: meal.name,
        ingredient,
        totalCost: ingredient.cost * meal.servings,
      })),
    )
    .sort((a, b) => b.totalCost - a.totalCost)
    .slice(0, 3);

  const recommendations = [
    `<div class="result-item"><h4>${message}</h4><p>Total: ₹${totalCost.toFixed(0)} | Budget: ₹${budget.toFixed(0)} | Per serving: ₹${perServing.toFixed(0)}</p></div>`,
  ];

  if (expensiveIngredients.length) {
    recommendations.push(
      `<div class="result-item"><h4>Top expensive ingredients</h4><p>${expensiveIngredients.map((item) => `${escapeHtml(item.ingredient.name)} (${escapeHtml(item.meal)}) - ₹${item.totalCost.toFixed(0)}`).join("<br>")}</p></div>`,
    );
  }

  if (status === "danger") {
    recommendations.push(
      '<div class="result-item"><h4>Save money</h4><p>Try tofu instead of chicken, water instead of milk in smoothies, or reduce servings for the most expensive meal.</p></div>',
    );
  } else if (status === "warning") {
    recommendations.push(
      '<div class="result-item"><h4>Small adjustment</h4><p>Swap one premium ingredient for a cheaper substitute to stay comfortably under budget.</p></div>',
    );
  } else {
    recommendations.push(
      '<div class="result-item"><h4>Extra room</h4><p>You can add a fruit snack or a small dessert without going over budget.</p></div>',
    );
  }

  elements.budgetRecommendation.innerHTML = recommendations.join("");
}

function updateBudgetUi(
  totalCost,
  budget,
  status,
  message,
  perServing = 0,
  gap = budget - totalCost,
) {
  elements.totalCostValue.textContent = `₹${totalCost.toFixed(0)}`;
  elements.perServingValue.textContent = `₹${perServing.toFixed(0)}`;
  elements.budgetGapValue.textContent =
    gap >= 0 ? `₹${gap.toFixed(0)} saved` : `₹${Math.abs(gap).toFixed(0)} over`;
  elements.budgetStatusBadge.className = `status-badge status-badge--${status}`;
  elements.budgetStatusBadge.textContent =
    status === "success"
      ? "On budget"
      : status === "warning"
        ? "Close to budget"
        : "Over budget";
  elements.budgetSummary.textContent = message;
}

function renderSubstitutionInsights() {
  const ingredientName = elements.subIngredientInput.value.trim().toLowerCase();
  if (!ingredientName) {
    renderMessage(
      elements.substitutionResult,
      "Type an ingredient to see substitution ideas.",
    );
    return;
  }

  const ownedItems = new Set(
    parseCommaSeparatedInput(elements.ownedItemsInput.value),
  );
  const selectedPreferences = getAllSelectedPreferences();
  const mealBudgetStatus = calculateBudgetStatus();
  const matches = substitutionData[ingredientName] || [];

  if (!matches.length) {
    renderMessage(
      elements.substitutionResult,
      "No direct substitution found in the current database. Try a similar ingredient or expand the data file.",
    );
    return;
  }

  const filteredMatches = matches
    .filter(
      (item) =>
        !item.dietaryTags ||
        item.dietaryTags.some((tag) =>
          selectedPreferences.length ? selectedPreferences.includes(tag) : true,
        ),
    )
    .map((item) => ({
      ...item,
      score: substitutionScore(item, mealBudgetStatus, ownedItems),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  elements.substitutionResult.innerHTML = filteredMatches
    .map(
      (item) => `
        <div class="result-item">
            <h4>${escapeHtml(capitalizeWords(ingredientName))} → ${escapeHtml(item.name)}</h4>
            <p>${escapeHtml(item.reason)}</p>
            <p>Pros: ${escapeHtml(item.pros.join(", "))}</p>
            <p>Cons: ${escapeHtml(item.cons.join(", "))}</p>
        </div>
    `,
    )
    .join("");

  if (!filteredMatches.length) {
    renderMessage(
      elements.substitutionResult,
      "No substitutions matched your dietary preferences. Clear one filter or try another ingredient.",
    );
  }
}

function getAllSelectedPreferences() {
  return mealTypes.flatMap(
    (mealType) => state.selectedMeals[mealType]?.dietaryPreferences || [],
  );
}

function calculateBudgetStatus() {
  const budget = clampNumber(elements.budgetInput.value, 1, 100000, 350);
  const totalCost = getSelectedMeals().reduce(
    (sum, meal) => sum + estimateMealCost(meal),
    0,
  );
  if (totalCost <= budget) {
    return "under";
  }
  if (totalCost <= budget * 1.1) {
    return "close";
  }
  return "over";
}

function substitutionScore(item, budgetStatus, ownedItems) {
  let score = 0;
  if (budgetStatus === "over" && item.priceTier === "cheap") score += 4;
  if (budgetStatus === "close" && item.priceTier !== "expensive") score += 2;
  if (ownedItems.has(item.name.toLowerCase())) score += 3;
  if (item.nutrition === "high-protein") score += 1;
  return score;
}

function estimateMealCost(meal) {
  if (typeof meal.estimatedCost === "number") {
    return meal.estimatedCost * meal.servings;
  }
  return meal.ingredients.reduce(
    (sum, ingredient) => sum + ingredient.cost * meal.servings,
    0,
  );
}

function multiplyQuantity(quantity, servings) {
  const match = String(quantity)
    .trim()
    .match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (!match) {
    return quantity;
  }

  const value = Number(match[1]);
  const unit = match[2].trim();
  const total = value * servings;
  return `${formatNumber(total)}${unit ? ` ${unit}` : ""}`;
}

function addQuantities(first, second) {
  const firstMatch = String(first)
    .trim()
    .match(/^(\d+(?:\.\d+)?)(.*)$/);
  const secondMatch = String(second)
    .trim()
    .match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (
    !firstMatch ||
    !secondMatch ||
    firstMatch[2].trim() !== secondMatch[2].trim()
  ) {
    return `${first} + ${second}`;
  }

  const total = Number(firstMatch[1]) + Number(secondMatch[1]);
  return `${formatNumber(total)}${firstMatch[2]}`;
}

function groupByCategory(items) {
  return items.reduce((grouped, item) => {
    const category = item.category || "Other";
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(item);
    grouped[category].sort((a, b) => a.name.localeCompare(b.name));
    return grouped;
  }, {});
}

function formatIngredient(ingredient, servings) {
  const quantity = multiplyQuantity(ingredient.quantity, servings);
  return `${quantity} ${ingredient.name}`;
}

function parseCommaSeparatedInput(value) {
  return String(value)
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, parsed));
}

function formatNumber(value) {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(/\.0$/, "");
}

function capitalizeWords(value) {
  return value.replace(/\b\w/g, (character) => character.toUpperCase());
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMessage(container, message) {
  container.innerHTML = `<div class="result-item"><p>${escapeHtml(message)}</p></div>`;
}
