import { useState } from "react";
import clock from "../assets/clock.svg";

const textMap = {
  "heading-1": "text-2xl",
  "heading-2": "text-xl",
  "heading-3": "text-lg",
  paragraph: "text-base leading-relaxed",
};

// The body of a recipe page. Used by the recipe page and the admin preview.
export default function RecipeView({ recipe, imageSrc }) {
  const [checked, setChecked] = useState(() => new Set());
  const totalIngredients = recipe.recipeIngredients?.length || 0;
  const count = [...checked].filter((index) => index < totalIngredients).length;

  const toggle = (index) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-chestnut/20 overflow-hidden">
      {imageSrc && (
        <img
          src={imageSrc}
          alt={""}
          width="1600"
          height="686"
          className="w-full aspect-[16/9] lg:aspect-[21/9] object-cover"
        />
      )}

      <div className="p-6 sm:p-10">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
          {recipe.recipeTitle}
        </h1>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600 mb-4">
          {recipe.recipeCategory && (
            <>
              <span className="font-medium uppercase tracking-wide text-xs">
                {recipe.recipeCategory.charAt(0) + recipe.recipeCategory.substring(1).toLowerCase()}
              </span>
              <span aria-hidden="true">&middot;</span>
            </>
          )}
          <span className="inline-flex items-center gap-1.5">
            <img src={clock} alt="" className="w-4 h-4 opacity-60" />
            {recipe.recipeTime}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 mb-8">
          {recipe.recipeTags?.map((tag, index) => (
            <span
              key={index}
              className="text-xs font-medium text-rustic-dark bg-chestnut/30 rounded-full px-3 py-1"
            >
              {tag}
            </span>
          ))}
        </div>

        {recipe.recipeDescription?.content.length > 0 && (
          <div className="max-w-3xl">
            <h2 className="font-display text-2xl mb-3">Description</h2>
            {recipe.recipeDescription.content.map((item, index) => {
              let size = textMap[item.nodeType];
              let bold =
                size === "text-2xl" || size === "text-xl" || size === "text-lg"
                  ? "font-bold"
                  : "";
              let styling = `${textMap[item.nodeType]} ${bold} text-stone-700 mb-4`;
              return (
                <p key={index} className={styling}>
                  {item.content[0].value}
                </p>
              );
            })}
          </div>
        )}

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
          <section className="rounded-xl bg-cream/40 ring-1 ring-chestnut/30 p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
              <h2 className="font-display text-2xl">Ingredients</h2>
              <p
                className={`text-sm font-medium ${
                  count != totalIngredients ? "text-stone-600" : "text-green-700"
                }`}
              >
                {count} of {totalIngredients} ready
              </p>
            </div>
            <p className="text-sm text-stone-600 mb-4">
              Click the checkboxes to mark off your ingredients!
            </p>
            <ul className="space-y-1">
              {recipe.recipeIngredients?.map((ingredient, index) => (
                <li key={index}>
                  <label className="flex items-start gap-3 rounded-lg px-2 py-1.5 cursor-pointer text-stone-800 hover:bg-white/60 has-[:checked]:line-through has-[:checked]:text-stone-400 transition-colors">
                    <input
                      type="checkbox"
                      className="mt-1 w-4 h-4 shrink-0 accent-rustic"
                      checked={checked.has(index)}
                      onChange={() => toggle(index)}
                    />
                    {ingredient}
                  </label>
                </li>
              ))}
            </ul>
            <p className="text-green-700 font-semibold mt-3">
              {totalIngredients > 0 && totalIngredients === count ? "Ready to Go! Good luck!!" : "\u00A0"}
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl mb-4">
              Instructions
            </h2>
            <ol className="space-y-5">
              {recipe.recipeInstructions?.map((step, index) => (
                <li key={index} className="flex gap-4">
                  <span className="flex items-center justify-center shrink-0 w-8 h-8 rounded-full bg-rustic text-white text-sm font-semibold">
                    {index + 1}
                  </span>
                  <span className="pt-1 leading-relaxed text-stone-700">{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
