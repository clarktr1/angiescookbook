import { useParams, useNavigate } from "react-router";
import { useState, useEffect } from "react";


import { Helmet } from "react-helmet";

import { client } from "../../api";
import ShareWidget from "../../components/share";
import RecipeView from "../../components/recipeview";
import { ctfImage } from "../../api";

export default function RecipePage() {
  const uuid = useParams().uuid;
  const [recipe, setData] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchData() {
      const response = await client.getEntries({
        content_type: "recipe",
        "fields.recipeSlug": uuid,
      });
      setData(response.items[0]?.fields || {});
    }
    fetchData();
  }, [uuid]);


  if (!recipe) {
    return <p>Loading...</p>;
  } else if (Object.keys(recipe).length === 0) {
    return (
      <div className="max-w-5xl mx-auto p-8 bg-white rounded-2xl shadow-sm ring-1 ring-chestnut/20">
        <h1 className="text-3xl font-bold mb-3">Recipe Not Found</h1>
        <p className="text-stone-600">The recipe you are looking for does not exist.</p>
      </div>
    );
  } else {
      return (
      <article className="max-w-5xl mx-auto">
        <title>{recipe.recipeTitle}</title>
        <Helmet>
          <meta name="description" content={recipe.recipeDescription?.content[0].content[0].value}/>
          <meta property="og:title" content={recipe.recipeTitle} />
          <meta property="og:description" content={recipe.recipeDescription?.content[0].content[0].value}/>
          <meta property="og:image" content={recipe.recipeImage?.fields.file.url} />
          <meta property="og:url" content={`https://accookbook.com/recipes/${recipe.recipeSlug}`}/>
          <meta property="og:title" content="Angie's Cookbook" />
        </Helmet>
        <div className="flex justify-between items-center mb-4">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-medium text-stone-700 hover:bg-chestnut/20 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <ShareWidget recipe={recipe} />
        </div>

        <RecipeView key={uuid} recipe={recipe} imageSrc={ctfImage(recipe.recipeImage?.fields.file.url, 1600)} />
      </article>
      );
  }  
}
