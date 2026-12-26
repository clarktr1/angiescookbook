import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { client, ctfImage } from "../../api";
import RecipeView from "../../components/recipeview";

const API = "/.netlify/functions/admin";
const PASSWORD_KEY = "adminPassword";

const inputClass = "w-full h-10 rounded-lg bg-white px-3 text-sm ring-1 ring-chestnut/60 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rustic/60";
const textareaClass = "w-full rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-chestnut/60 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rustic/60";
const primaryButton = "inline-flex items-center justify-center h-10 px-5 rounded-lg bg-rustic text-white text-sm font-medium hover:bg-rustic-dark transition-colors disabled:opacity-60";
const cardClass = "bg-white rounded-2xl shadow-sm ring-1 ring-chestnut/20 p-6 sm:p-8";

async function adminFetch(password, { method = "GET", query = "", body } = {}) {
  const res = await fetch(API + query, {
    method,
    headers: {
      Authorization: `Bearer ${password}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
  });
  let data;
  try {
    data = await res.json();
  } catch {
    // Plain `npm run dev` serves index.html here instead of the function.
    throw new Error("Admin API isn't reachable. Run the site with `npx netlify dev`.");
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Downscale to at most 2000px and re-encode as JPEG so uploads stay well
// under Netlify's request size limit.
async function prepareImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  const dataUrl = await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
  return {
    fileName: file.name.replace(/\.[^.]+$/, "") + ".jpg",
    contentType: "image/jpeg",
    data: dataUrl.split(",")[1],
  };
}

// Must match the values allowed for recipeCategory in Contentful.
const CATEGORIES = [
  "American", "Beef", "Chicken", "Chinese", "Dessert", "Italian", "Pasta", "Pizza",
  "Pork", "Salad", "Soup", "Vegetarian", "Breakfast", "LIV CARBONARO", "LUNCH", "DINNER",
];

const TAGS = [
  "Dinner", "Breakfast", "Dessert", "Easy", "Quick", "Hearty", "Healthy", "Sweet",
  "Savory", "Bread", "Asian", "Mexican", "Italian", "Crock Pot", "Large Batch",
];

const HOURS = Array.from({ length: 25 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

const secondaryButton = "inline-flex shrink-0 items-center justify-center h-10 px-4 rounded-lg bg-white text-sm font-medium text-stone-700 ring-1 ring-chestnut/60 hover:bg-chestnut/20 transition-colors disabled:opacity-40 disabled:pointer-events-none";

const titleCase = (text) => text.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

// e.g. 1 hr 15 mins, 45 mins, 2 hrs
function formatTime(hours, minutes) {
  const parts = [];
  if (hours) parts.push(`${hours} ${hours === 1 ? "hr" : "hrs"}`);
  if (minutes) parts.push(`${minutes} mins`);
  return parts.join(" ");
}

// Mirrors the server's description -> rich text conversion, for the preview.
const toParagraphs = (text) =>
  text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    .map((value) => ({ nodeType: "paragraph", content: [{ value }] }));

function FieldLabel({ label, hint, required, as: Tag = "span" }) {
  return (
    <Tag className="block text-sm font-medium text-stone-700 mb-1.5">
      {label}
      {required && <span className="text-rustic"> *</span>}
      {hint && <span className="ml-2 font-normal text-stone-500">{hint}</span>}
    </Tag>
  );
}

function Field({ children, ...labelProps }) {
  return (
    <label className="block">
      <FieldLabel {...labelProps} />
      {children}
    </label>
  );
}

// For controls that aren't a single input (chips, list builders).
function FieldGroup({ children, ...labelProps }) {
  return (
    <fieldset className="min-w-0">
      <FieldLabel as="legend" {...labelProps} />
      {children}
    </fieldset>
  );
}

function ListBuilder({ items, draft, onItemsChange, onDraftChange, placeholder, numbered, multiline }) {
  const add = () => {
    const value = draft.trim();
    if (!value) return;
    onItemsChange([...items, value]);
    onDraftChange("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      add();
    }
  };

  const Input = multiline ? "textarea" : "input";

  return (
    <div>
      <div className="flex items-start gap-2">
        <Input
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          rows={multiline ? 2 : undefined}
          className={multiline ? textareaClass : inputClass}
        />
        <button type="button" onClick={add} disabled={!draft.trim()} className={secondaryButton}>
          Add
        </button>
      </div>
      {items.length > 0 && (
        <ol className="mt-3 space-y-1.5">
          {items.map((item, index) => (
            <li key={index} className="flex items-start gap-3 rounded-lg bg-stone-50 ring-1 ring-chestnut/20 px-3 py-2 text-sm">
              <span className="shrink-0 w-5 text-right tabular-nums text-stone-400">{numbered ? `${index + 1}.` : "•"}</span>
              <span className="flex-1 min-w-0 break-words">{item}</span>
              <button
                type="button"
                onClick={() => onItemsChange(items.filter((_, i) => i !== index))}
                aria-label={`Remove "${item}"`}
                className="flex items-center justify-center w-6 h-6 shrink-0 rounded-full text-stone-400 hover:text-red-700 hover:bg-red-50 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function LoginForm({ onLogin }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminFetch(password);
      onLogin(password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`${cardClass} max-w-sm mx-auto`}>
      <h1 className="font-display text-3xl mb-1">Admin</h1>
      <p className="text-sm text-stone-600 mb-6">Enter the admin password to manage recipes.</p>
      <Field label="Password">
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </Field>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={busy || !password} className={`${primaryButton} w-full mt-6`}>
        {busy ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}

const emptyForm = {
  title: "",
  category: "",
  hours: 0,
  minutes: 0,
  tags: [],
  description: "",
  ingredients: [],
  ingredientDraft: "",
  instructions: [],
  instructionDraft: "",
};

function NewRecipeForm({ password, onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [photoKey, setPhotoKey] = useState(0);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const setField = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const time = formatTime(form.hours, form.minutes);

  const toggleTag = (tag) => {
    const on = form.tags.includes(tag);
    // Keep tags in the TAGS order regardless of click order.
    setField("tags")(TAGS.filter((t) => (t === tag ? !on : form.tags.includes(t))));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setCreated(null);

    const missing = [
      !form.title.trim() && "a title",
      !time && "a time",
      !form.tags.length && "at least one tag",
      !form.ingredients.length && "at least one ingredient",
      !form.instructions.length && "at least one instruction",
    ].filter(Boolean);
    if (missing.length) return setError(`Please add ${missing.join(", ")}.`);
    if (form.ingredientDraft.trim() || form.instructionDraft.trim()) {
      return setError("There's text in an ingredient or instruction box that hasn't been added. Click Add, or clear it.");
    }

    setBusy(true);
    try {
      const recipe = await adminFetch(password, {
        method: "POST",
        body: {
          title: form.title,
          category: form.category,
          time,
          tags: form.tags,
          description: form.description,
          ingredients: form.ingredients,
          instructions: form.instructions,
          image: photo ? await prepareImage(photo) : undefined,
        },
      });
      setCreated(recipe);
      onCreated(recipe);
      setForm(emptyForm);
      setPhoto(null);
      setPhotoKey((k) => k + 1); // clears the file input
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const previewRecipe = {
    recipeTitle: form.title.trim() || "Untitled recipe",
    recipeCategory: form.category,
    recipeTime: time || "—",
    recipeTags: form.tags,
    recipeDescription: { content: toParagraphs(form.description) },
    recipeIngredients: form.ingredients,
    recipeInstructions: form.instructions,
  };

  return (
    <form onSubmit={handleSubmit} className={cardClass}>
      <h2 className="font-display text-2xl mb-6">New recipe</h2>

      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <Field label="Title" required>
            <input required value={form.title} onChange={(e) => setField("title")(e.target.value)} className={inputClass} />
          </Field>
        </div>

        <Field label="Category">
          <select value={form.category} onChange={(e) => setField("category")(e.target.value)} className={inputClass}>
            <option value="">No category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
          </select>
        </Field>

        <FieldGroup label="Time" required>
          <div className="flex gap-2">
            <select aria-label="Hours" value={form.hours} onChange={(e) => setField("hours")(Number(e.target.value))} className={inputClass}>
              {HOURS.map((h) => <option key={h} value={h}>{h} {h === 1 ? "hr" : "hrs"}</option>)}
            </select>
            <select aria-label="Minutes" value={form.minutes} onChange={(e) => setField("minutes")(Number(e.target.value))} className={inputClass}>
              {MINUTES.map((m) => <option key={m} value={m}>{m} mins</option>)}
            </select>
          </div>
        </FieldGroup>

        <div className="lg:col-span-2">
          <FieldGroup label="Tags" hint="pick at least one" required>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((tag) => {
                const on = form.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-medium ring-1 transition-colors ${
                      on ? "bg-rustic text-white ring-rustic hover:bg-rustic-dark" : "bg-white text-stone-700 ring-chestnut/60 hover:bg-chestnut/20"
                    }`}
                  >
                    {on && (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                    {tag}
                  </button>
                );
              })}
            </div>
          </FieldGroup>
        </div>

        <div className="lg:col-span-2">
          <Field label="Description" hint="blank line between paragraphs">
            <textarea rows={4} value={form.description} onChange={(e) => setField("description")(e.target.value)} className={textareaClass} />
          </Field>
        </div>

        <FieldGroup label="Ingredients" hint="Enter or Add for each" required>
          <ListBuilder
            items={form.ingredients}
            draft={form.ingredientDraft}
            onItemsChange={setField("ingredients")}
            onDraftChange={setField("ingredientDraft")}
            placeholder="e.g. 2 cups flour"
          />
        </FieldGroup>

        <FieldGroup label="Instructions" hint="Enter or Add for each step" required>
          <ListBuilder
            items={form.instructions}
            draft={form.instructionDraft}
            onItemsChange={setField("instructions")}
            onDraftChange={setField("instructionDraft")}
            placeholder="e.g. Preheat the oven to 375°F."
            numbered
            multiline
          />
        </FieldGroup>

        <div className="lg:col-span-2">
          <Field label="Photo">
            <input
              key={photoKey}
              type="file"
              accept="image/*"
              onChange={(e) => setPhoto(e.target.files[0] || null)}
              className="block w-full text-sm text-stone-600 file:mr-3 file:h-10 file:px-4 file:rounded-lg file:border-0 file:bg-chestnut/30 file:text-sm file:font-medium file:text-rustic-dark hover:file:bg-chestnut/50 file:cursor-pointer"
            />
          </Field>
        </div>
      </div>

      <div className="mt-10 border-t border-chestnut/30 pt-8">
        <h3 className="font-display text-2xl">Preview</h3>
        <p className="text-sm text-stone-600 mb-4">This is how the recipe page will look.</p>
        <div className="rounded-2xl bg-cream p-3 sm:p-6">
          <RecipeView recipe={previewRecipe} imageSrc={preview} />
        </div>
      </div>

      {error && <p className="mt-6 text-sm text-red-700">{error}</p>}
      {created && (
        <p className="mt-6 text-sm text-green-800 bg-green-50 ring-1 ring-green-200 rounded-lg px-4 py-3">
          &ldquo;{created.title}&rdquo; is published.{" "}
          <Link to={`/recipes/${created.slug}`} className="font-medium underline">View recipe</Link>
          <span className="text-green-700"> (can take a few seconds to appear on the site)</span>
        </p>
      )}

      <div className="mt-6 flex justify-end">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? "Publishing…" : "Publish recipe"}
        </button>
      </div>
    </form>
  );
}

function RecipeManager({ password, recipes, onDeleted }) {
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState("");

  const handleDelete = async (recipe) => {
    if (!window.confirm(`Delete "${recipe.title}"? This can't be undone.`)) return;
    setDeleting(recipe.id);
    setError("");
    try {
      await adminFetch(password, { method: "DELETE", query: `?id=${encodeURIComponent(recipe.id)}` });
      onDeleted(recipe.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section className={cardClass}>
      <h2 className="font-display text-2xl mb-1">Recipes</h2>
      <p className="text-sm text-stone-600 mb-5">{recipes.length} published</p>
      {error && <p className="mb-4 text-sm text-red-700">{error}</p>}
      <ul className="divide-y divide-chestnut/20">
        {recipes.map((recipe) => (
          <li key={recipe.id} className="flex items-center gap-4 py-3">
            {recipe.image ? (
              <img src={ctfImage(recipe.image, 96)} alt="" width="48" height="48" loading="lazy" className="w-12 h-12 shrink-0 rounded-lg object-cover" />
            ) : (
              <div className="w-12 h-12 shrink-0 rounded-lg bg-chestnut/20" />
            )}
            <div className="flex-1 min-w-0">
              <Link to={`/recipes/${recipe.slug}`} className="block truncate font-medium hover:text-rustic">
                {recipe.title}
              </Link>
              {recipe.category && <p className="text-xs uppercase tracking-wide text-stone-500">{recipe.category}</p>}
            </div>
            <button
              onClick={() => handleDelete(recipe)}
              disabled={deleting === recipe.id}
              className="shrink-0 h-9 px-3 rounded-lg text-sm font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50 transition-colors disabled:opacity-60"
            >
              {deleting === recipe.id ? "Deleting…" : "Delete"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AdminPage() {
  const [password, setPassword] = useState(() => sessionStorage.getItem(PASSWORD_KEY));
  const [recipes, setRecipes] = useState([]);

  useEffect(() => {
    if (!password) return;
    async function fetchData() {
      const response = await client.getEntries({
        content_type: "recipe",
        order: "-sys.createdAt",
        select: ["sys.id", "fields.recipeTitle", "fields.recipeSlug", "fields.recipeCategory", "fields.recipeImage"],
        limit: 1000,
      });
      setRecipes(response.items.map((item) => ({
        id: item.sys.id,
        title: item.fields.recipeTitle,
        slug: item.fields.recipeSlug,
        category: item.fields.recipeCategory,
        image: item.fields.recipeImage?.fields?.file?.url,
      })));
    }
    fetchData();
  }, [password]);

  const handleLogin = (value) => {
    sessionStorage.setItem(PASSWORD_KEY, value);
    setPassword(value);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(PASSWORD_KEY);
    setPassword(null);
  };

  return (
    <div className="w-full">
      <title>Admin - Angie&apos;s Cookbook</title>
      <Helmet>
        <meta name="robots" content="noindex" />
      </Helmet>
      {!password ? (
        <LoginForm onLogin={handleLogin} />
      ) : (
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-display text-3xl">Admin</h1>
            <button onClick={handleLogout} className="h-10 px-4 rounded-lg text-sm font-medium text-stone-700 hover:bg-chestnut/20 transition-colors">
              Log out
            </button>
          </div>
          <NewRecipeForm
            password={password}
            onCreated={(recipe) => setRecipes((list) => [{ ...recipe, image: null }, ...list])}
          />
          <RecipeManager
            password={password}
            recipes={recipes}
            onDeleted={(id) => setRecipes((list) => list.filter((r) => r.id !== id))}
          />
        </div>
      )}
    </div>
  );
}
