import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import RecipeCard from "../../components/recipecard";
import { ListToolbar, Pagination } from "../../components/listcontrols";
import logo from "../../assets/leaf.png";
import { client } from "../../api";

export default function AllRecipes() {
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [sort, setSort] = useState("Alphabetical A-Z");

  const handleSort = (sort) => {
    switch (sort) {
      case "Alphabetical A-Z":
        return "fields.recipeTitle";
      case "Alphabetical Z-A":
        return "-fields.recipeTitle";
      case "Most Recent":
        return "-sys.createdAt";
      case "Oldest":
        return "sys.createdAt";
      default:
        return "fields.recipeTitle";
    }
  };

  useEffect(() => {
    async function fetchData(page, limit) {
      const skip = (page - 1) * limit;
      const response = await client.getEntries({
        content_type: "recipe",
        order: handleSort(sort),
        limit,
        skip,
      });
      setData(response.items);
      setTotal(response.total);
    }
    fetchData(currentPage, itemsPerPage);

    const recipeElement = document.getElementById("recipe-container");
    if (recipeElement) {
      recipeElement.scrollIntoView({ behavior: "smooth" });
    }
    
  }, [currentPage, itemsPerPage, sort]);

  const totalPages = Math.ceil(total / itemsPerPage);
  const showingTo = Math.min(currentPage * itemsPerPage, total);
  const showingFrom = total === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;

  return (
    <div className="w-full scroll-mt-24" id="recipe-container">
      <Helmet>
        <title>All Recipes</title>
        <meta name="description" content="Explore all recipes in Angie's Cookbook." />
        <meta property="og:title" content="All Recipes - Angie's Cookbook" />
        <meta property="og:description" content="Explore all recipes in Angie's Cookbook." />
        <meta property="og:image" content={logo} />
        <meta property="og:url" content="https://accookbook.com/recipes" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Angie's Cookbook" />
        <meta property="og:locale" content="en_US" />
      </Helmet>
      <h2 className="font-display text-3xl mb-6">All Recipes</h2>
      <ListToolbar
        showingFrom={showingFrom}
        showingTo={showingTo}
        total={total}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={(num) => {
          setCurrentPage(1); // Reset to page 1 on change
          setItemsPerPage(num);
        }}
        sort={sort}
        onSortChange={setSort}
      />

      {/* Recipe Grid */}
      <div id='recipe' className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data?.length > 0 ? (
          data.map((recipe, index) => <RecipeCard key={index} data={recipe} />)
        ) : (
          <p className="text-stone-500">No recipes found.</p>
        )}
      </div>

      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
    </div>
  );
}
