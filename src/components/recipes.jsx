import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import RecipeCard from '../components/recipecard'
import { client } from '../api'

function RandomRecipeButton() {
    const [rolling, setRolling] = useState(false)
    const navigate = useNavigate()

    const handleRandom = async () => {
        setRolling(true)
        try {
            const { total } = await client.getEntries({ content_type: 'recipe', limit: 0 })
            const response = await client.getEntries({
                content_type: 'recipe',
                order: 'sys.id',
                select: ['fields.recipeSlug'],
                limit: 1,
                skip: Math.floor(Math.random() * total),
            })
            const slug = response.items[0]?.fields.recipeSlug
            if (slug) navigate(`/recipes/${slug}`)
        } finally {
            setRolling(false)
        }
    }

    return (
        <button
            onClick={handleRandom}
            disabled={rolling}
            className="inline-flex shrink-0 items-center gap-2 h-10 px-4 rounded-full bg-white text-sm font-medium text-stone-700 shadow-sm ring-1 ring-chestnut/60 hover:cursor-pointer hover:text-rustic hover:ring-rustic/60 transition disabled:opacity-60"
        >
            <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 ${rolling ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1" fill="currentColor" />
                <circle cx="15.5" cy="15.5" r="1" fill="currentColor" />
                <circle cx="12" cy="12" r="1" fill="currentColor" />
            </svg>
            Surprise me
        </button>
    )
}

export default function RecipeList() {

    const [data, setData] = useState([])

    useEffect (() => {
        window.scrollTo(0, 0);
        async function fetchData() {
            const response = await client.getEntries({
                content_type: 'recipe',
                order: '-sys.createdAt',
                limit: 5,
            })
            setData(response.items)
        }
        fetchData()
    }, [])

    return (
        <section className="w-full">
            <div className="flex items-end justify-between gap-4 mb-6">
                <h2 className="font-display text-3xl">Recent Recipes</h2>
                <RandomRecipeButton />
            </div>
            <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {data?.length > 0 ? (
                    data.map((recipe, index) => (
                        <div key={index} className={index === 0 ? 'sm:col-span-2 lg:row-span-2' : ''}>
                            <RecipeCard data={recipe} featured={index === 0} />
                        </div>
                    ))
                ) : (
                    <p className="text-stone-500">No recipes found.</p>
                )}

            </div>
        </section>
    );
}
