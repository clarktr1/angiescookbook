import { Link, useNavigate } from 'react-router-dom';
import clock from '../assets/clock.svg';
import { ctfImage } from '../api';

function TagButton({ tag }) {
    const navigate = useNavigate();

    const handleTagClick = () => {
        navigate(`/recipes/search?category=recipeTags&value=${tag}`);
    };

    return (
        <button
            onClick={handleTagClick}
            className="text-xs font-medium text-rustic-dark bg-chestnut/30 hover:bg-chestnut/50 rounded-full px-3 py-1 transition-colors duration-200"
        >
            {tag}
        </button>
    );
}

export default function RecipeCard({ data, featured = false }) {
    if (!data || data.length === 0) {
        return <p>Loading...</p>;
    }

    const fields = data.fields;

    return (
        <div className="w-full h-full flex flex-col bg-white rounded-xl shadow-sm ring-1 ring-chestnut/20 overflow-hidden transition duration-200 hover:shadow-lg hover:-translate-y-0.5">
            <Link to={`/recipes/${fields.recipeSlug}`} className={featured ? "relative block lg:flex-1 lg:min-h-64" : "block"}>
                <img
                    className={featured
                        ? "w-full aspect-[16/9] object-cover lg:absolute lg:inset-0 lg:h-full lg:aspect-auto"
                        : "w-full aspect-[4/3] object-cover"}
                    src={ctfImage(fields.recipeImage.fields.file.url, featured ? 1200 : 600)}
                    alt={fields.recipeTitle || 'Recipe image'}
                    width={featured ? 1200 : 600}
                    height={featured ? 675 : 450}
                    loading={featured ? "eager" : "lazy"}
                    fetchPriority={featured ? "high" : "auto"}
                />
            </Link>

            <div className={`flex flex-col p-5 ${featured ? "sm:p-6" : "flex-1"}`}>
                <p className="text-xs font-medium uppercase tracking-wide text-stone-500 mb-1">
                    {fields.recipeCategory.charAt(0).toUpperCase() + fields.recipeCategory.slice(1).toLowerCase()}
                </p>
                <h3 className={`font-semibold text-stone-800 leading-snug line-clamp-2 mb-3 ${featured ? "text-2xl sm:text-3xl" : "text-lg"}`}>
                    {fields.recipeTitle}
                </h3>

                <div className="flex flex-wrap gap-2 mb-4">
                    {fields.recipeTags.map((tag, index) => (
                        <TagButton key={index} tag={tag} />
                    ))}
                </div>

                <div className="mt-auto flex items-center justify-between gap-3">
                    <div className="flex flex-1 min-w-0 items-center gap-1.5">
                        <img src={clock} alt="" className="w-4 h-4 shrink-0 opacity-60" />
                        <p className="truncate text-sm text-stone-600" title={fields.recipeTime}>{fields.recipeTime}</p>
                    </div>
                    <Link
                        to={`/recipes/${fields.recipeSlug}`}
                        className="inline-flex shrink-0 items-center h-9 px-4 whitespace-nowrap bg-rustic text-white rounded-lg text-sm font-medium hover:bg-rustic-dark transition-colors duration-200"
                    >
                        Read More
                    </Link>
                </div>
            </div>
        </div>
    );
}
