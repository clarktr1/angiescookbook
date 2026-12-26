import { forwardRef, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { client, ctfImage } from "../../api";
import RecipeView from "../../components/recipeview";
import { Pagination } from "../../components/listcontrols";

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

const iconButton = "flex items-center justify-center w-6 h-6 shrink-0 rounded-full text-stone-400 transition-colors disabled:opacity-30 disabled:pointer-events-none";

function Icon({ d }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function ListBuilder({ items, draft, onItemsChange, onDraftChange, placeholder, numbered, multiline }) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [editText, setEditText] = useState("");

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

  const startEdit = (index) => {
    setEditingIndex(index);
    setEditText(items[index]);
  };

  const saveEdit = () => {
    const value = editText.trim();
    if (value) onItemsChange(items.map((item, i) => (i === editingIndex ? value : item)));
    setEditingIndex(null);
  };

  const handleEditKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      saveEdit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setEditingIndex(null);
    }
  };

  const move = (index, offset) => {
    const next = [...items];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onItemsChange(next);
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
              {editingIndex === index ? (
                <Input
                  autoFocus
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={handleEditKeyDown}
                  onBlur={saveEdit}
                  aria-label={`Edit "${item}"`}
                  rows={multiline ? 3 : undefined}
                  className={`${multiline ? textareaClass : inputClass} flex-1 min-w-0`}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => startEdit(index)}
                  title="Click to edit"
                  className="flex-1 min-w-0 break-words text-left rounded hover:text-rustic"
                >
                  {item}
                </button>
              )}
              <div className="flex shrink-0 items-center gap-0.5">
                <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move "${item}" up`} className={`${iconButton} hover:text-stone-700 hover:bg-stone-200`}>
                  <Icon d="m18 15-6-6-6 6" />
                </button>
                <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} aria-label={`Move "${item}" down`} className={`${iconButton} hover:text-stone-700 hover:bg-stone-200`}>
                  <Icon d="m6 9 6 6 6-6" />
                </button>
                <button
                  type="button"
                  onClick={() => onItemsChange(items.filter((_, i) => i !== index))}
                  aria-label={`Remove "${item}"`}
                  className={`${iconButton} hover:text-red-700 hover:bg-red-50`}
                >
                  <Icon d="M18 6 6 18M6 6l12 12" />
                </button>
              </div>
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

const formFromRecipe = (recipe) => ({
  ...emptyForm,
  title: recipe.title,
  category: recipe.category,
  tags: recipe.tags,
  description: recipe.description,
  ingredients: recipe.ingredients,
  instructions: recipe.instructions,
});

const RecipeForm = forwardRef(function RecipeForm({ password, editing, onCancelEdit, onSaved }, ref) {
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [photoKey, setPhotoKey] = useState(0);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);
  const [customTags, setCustomTags] = useState([]);
  const [tagDraft, setTagDraft] = useState(null); // null = "Other" box closed

  useEffect(() => {
    setForm(editing ? formFromRecipe(editing) : emptyForm);
    setCustomTags(editing ? editing.tags.filter((t) => !TAGS.includes(t)) : []);
    setTagDraft(null);
    setPhoto(null);
    setPhotoKey((k) => k + 1); // clears the file input
    setError("");
    if (editing) setSaved(null);
  }, [editing]);

  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const setField = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  // Title and time can't be changed when editing, so show the stored time as is.
  const time = editing ? editing.time : formatTime(form.hours, form.minutes);

  // Keep options a recipe already uses even if they're not in the standard lists.
  const categories = form.category && !CATEGORIES.includes(form.category) ? [...CATEGORIES, form.category] : CATEGORIES;
  const tagOptions = [...TAGS, ...customTags];

  const toggleTag = (tag) => {
    const on = form.tags.includes(tag);
    // Keep tags in the option order regardless of click order.
    setField("tags")(tagOptions.filter((t) => (t === tag ? !on : form.tags.includes(t))));
  };

  const addCustomTag = () => {
    const value = (tagDraft || "").trim();
    setTagDraft(null);
    if (!value) return;
    const existing = tagOptions.find((t) => t.toLowerCase() === value.toLowerCase());
    if (existing) {
      if (!form.tags.includes(existing)) toggleTag(existing);
      return;
    }
    setCustomTags((list) => [...list, value]);
    setField("tags")([...form.tags, value]);
  };

  const handleTagDraftKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault(); // don't submit the form
      addCustomTag();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setTagDraft(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaved(null);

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
        method: editing ? "PUT" : "POST",
        query: editing ? `?id=${encodeURIComponent(editing.id)}` : "",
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
      setSaved({ ...recipe, updated: Boolean(editing) });
      onSaved(recipe, Boolean(editing));
      setForm(emptyForm);
      setCustomTags([]);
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
    <form ref={ref} onSubmit={handleSubmit} className={`${cardClass} scroll-mt-6`}>
      <div className="flex items-start justify-between gap-4 mb-6">
        <h2 className="font-display text-2xl min-w-0 break-words">
          {editing ? <>Edit recipe: {editing.title}</> : "New recipe"}
        </h2>
        {editing && (
          <button type="button" onClick={onCancelEdit} className={secondaryButton}>
            Cancel
          </button>
        )}
      </div>

      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <Field label="Title" required hint={editing && "can't be changed"}>
            <input required readOnly={Boolean(editing)} value={form.title} onChange={(e) => setField("title")(e.target.value)} className={`${inputClass} read-only:bg-stone-100 read-only:text-stone-500`} />
          </Field>
        </div>

        <Field label="Category">
          <select value={form.category} onChange={(e) => setField("category")(e.target.value)} className={inputClass}>
            <option value="">No category</option>
            {categories.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
          </select>
        </Field>

        {editing ? (
          <Field label="Time" hint="can't be changed">
            <input readOnly value={editing.time} className={`${inputClass} bg-stone-100 text-stone-500`} />
          </Field>
        ) : (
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
        )}

        <div className="lg:col-span-2">
          <FieldGroup label="Tags" hint="pick at least one" required>
            <div className="flex flex-wrap gap-2">
              {tagOptions.map((tag) => {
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
              {tagDraft === null ? (
                <button
                  type="button"
                  onClick={() => setTagDraft("")}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-medium text-stone-600 border border-dashed border-chestnut hover:text-rustic-dark hover:bg-chestnut/20 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Other
                </button>
              ) : (
                <input
                  autoFocus
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={handleTagDraftKeyDown}
                  onBlur={addCustomTag}
                  placeholder="New tag, then Enter"
                  aria-label="New tag"
                  className="h-9 w-44 rounded-full bg-white px-3.5 text-sm ring-1 ring-chestnut/60 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rustic/60"
                />
              )}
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
          <RecipeView recipe={previewRecipe} imageSrc={preview || (editing?.image && ctfImage(editing.image, 1600))} />
        </div>
      </div>

      {error && <p className="mt-6 text-sm text-red-700">{error}</p>}
      {saved && (
        <p className="mt-6 text-sm text-green-800 bg-green-50 ring-1 ring-green-200 rounded-lg px-4 py-3">
          &ldquo;{saved.title}&rdquo; is {saved.updated ? "updated" : "published"}.{" "}
          <Link to={`/recipes/${saved.slug}`} target="_blank" rel="noopener noreferrer" className="font-medium underline">View recipe</Link>
          <span className="text-green-700"> (can take a few seconds to appear on the site)</span>
        </p>
      )}

      <div className="mt-6 flex justify-end">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy ? (editing ? "Saving…" : "Publishing…") : (editing ? "Save changes" : "Publish recipe")}
        </button>
      </div>
    </form>
  );
});

const PAGE_SIZE = 10;

function RecipeManager({ password, recipes, editingId, onEdit, onDeleted }) {
  const [deleting, setDeleting] = useState(null);
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const query = search.trim().toLowerCase();
  const matches = query
    ? recipes.filter((r) => r.title?.toLowerCase().includes(query) || r.category?.toLowerCase().includes(query))
    : recipes;
  const totalPages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages); // e.g. after deleting the last recipe on a page
  const shown = matches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleEdit = async (recipe) => {
    setLoading(recipe.id);
    setError("");
    try {
      onEdit(await adminFetch(password, { query: `?id=${encodeURIComponent(recipe.id)}` }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  };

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-2xl mb-1">Recipes</h2>
          <p className="text-sm text-stone-600">
            {query ? `${matches.length} of ${recipes.length} match` : `${recipes.length} published`}
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by title or category…"
          aria-label="Search recipes"
          className={`${inputClass} sm:w-72`}
        />
      </div>
      {error && <p className="mb-4 text-sm text-red-700">{error}</p>}
      {query && matches.length === 0 && <p className="py-3 text-sm text-stone-600">No recipes match &ldquo;{search.trim()}&rdquo;.</p>}
      <ul className="divide-y divide-chestnut/20">
        {shown.map((recipe) => (
          <li key={recipe.id} className="flex items-center gap-4 py-3">
            {recipe.image ? (
              <img src={ctfImage(recipe.image, 96)} alt="" width="48" height="48" loading="lazy" className="w-12 h-12 shrink-0 rounded-lg object-cover" />
            ) : (
              <div className="w-12 h-12 shrink-0 rounded-lg bg-chestnut/20" />
            )}
            <div className="flex-1 min-w-0">
              <Link to={`/recipes/${recipe.slug}`} target="_blank" rel="noopener noreferrer" className="block truncate font-medium hover:text-rustic">
                {recipe.title}
              </Link>
              {recipe.category && <p className="text-xs uppercase tracking-wide text-stone-500">{recipe.category}</p>}
            </div>
            <button
              onClick={() => handleEdit(recipe)}
              disabled={loading === recipe.id || editingId === recipe.id}
              className="shrink-0 h-9 px-3 rounded-lg text-sm font-medium text-stone-700 ring-1 ring-chestnut/60 hover:bg-chestnut/20 transition-colors disabled:opacity-60"
            >
              {loading === recipe.id ? "Loading…" : editingId === recipe.id ? "Editing" : "Edit"}
            </button>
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
      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
    </section>
  );
}
export default function AdminPage() {
  const [password, setPassword] = useState(() => sessionStorage.getItem(PASSWORD_KEY));
  const [recipes, setRecipes] = useState([]);
  const [editing, setEditing] = useState(null);
  const formRef = useRef(null);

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

  const handleEdit = (recipe) => {
    setEditing(recipe);
    formRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSaved = (recipe, updated) => {
    if (!updated) {
      setRecipes((list) => [{ ...recipe, image: null }, ...list]);
    } else {
      setRecipes((list) => list.map((r) => (r.id === recipe.id ? { ...r, ...recipe, image: recipe.image || r.image } : r)));
      setEditing(null);
    }
  };

  const handleDeleted = (id) => {
    setRecipes((list) => list.filter((r) => r.id !== id));
    if (editing?.id === id) setEditing(null);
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
          <RecipeForm
            ref={formRef}
            password={password}
            editing={editing}
            onCancelEdit={() => setEditing(null)}
            onSaved={handleSaved}
          />
          <RecipeManager
            password={password}
            recipes={recipes}
            editingId={editing?.id}
            onEdit={handleEdit}
            onDeleted={handleDeleted}
          />
        </div>
      )}
    </div>
  );
}
