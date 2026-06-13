# Cooking To-Do List

A simple AI-style micro-app that helps users plan breakfast, lunch, and dinner, create a smart grocery list, find ingredient substitutions, and check whether the meal plan stays inside budget.

## What it does

- Step-by-step meal planning for breakfast, lunch, and dinner
- Meal suggestions filtered by dietary preference, cooking time, season, and budget
- Automatic grocery list generation with grouped categories and combined quantities
- Ingredient substitution lookup with dietary and budget-aware alternatives
- Real-time budget feasibility checks with alerts for on-budget, close-to-budget, and over-budget plans
- Accessible UI with keyboard support, labels, and clear color states

## Tech stack

- Frontend: HTML5, CSS3, JavaScript ES modules
- Data: JSON files for meal and substitution databases
- Deployment: Static hosting on Netlify, Vercel, or GitHub Pages
- Backend: None required

## Local run

Because the app loads JSON data files, run it from a local web server instead of opening the HTML file directly.

### Option 1: Python

From the project root:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000/frontend/
```

### Option 2: VS Code Live Server

- Install the Live Server extension
- Open `frontend/index.html`
- Start Live Server from VS Code

## How to use

1. Set your daily budget and season.
2. Enter ingredients you already have, if any.
3. Plan breakfast first, then lunch, then dinner.
4. Pick a suggested meal or type a custom label on top of a selected template.
5. Review the grocery list, substitution options, and budget result.

## Deployment

### Netlify

1. Push the project to a public GitHub repository.
2. In Netlify, choose New site from Git.
3. Import the repository.
4. Set the publish directory to the project root or serve `frontend/` as the site entry.
5. Deploy.

### Vercel

1. Push the project to a public GitHub repository.
2. Import the repository in Vercel.
3. Use the repository root as the project source.
4. Deploy as a static site.

### GitHub Pages

1. Push the project to GitHub.
2. Enable GitHub Pages in repository settings.
3. Point Pages to the branch and folder that contains the site entry.
4. Publish.

## File structure

- `frontend/index.html` - app shell and layout
- `frontend/styles.css` - visual design and responsive layout
- `frontend/app.js` - meal planning logic, grocery generation, substitutions, and budget checks
- `data/mealDatabase.json` - meal catalog
- `data/substitutionDatabase.json` - ingredient substitution catalog

## Notes

- The app uses simple rule-based filtering instead of a heavy AI framework.
- No sensitive data is stored.
- Input validation is built in for servings, budget, and meal selection.
- The app is designed to be fast and easy to deploy for free.
