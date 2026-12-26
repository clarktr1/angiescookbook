import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { client } from "../../api";
import RecipeCard from '../../components/recipecard';
import { ListToolbar, Pagination } from '../../components/listcontrols';

export default function SearchPage() {
    const location = useLocation();
    const query = new URLSearchParams(location.search);
    const category = query.get('category');
    const value = query.get('value');

    // Remount on a new query so paging/sort state starts fresh.
    return <SearchResults key={`${category}:${value}`} category={category} value={value} />;
}

function SearchResults({ category, value }) {
    const [data, setData] = useState([]);
    const [total, setTotal] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(12);
    const [sort, setSort] = useState('Alphabetical A-Z');
    const totalPages = Math.ceil(total / itemsPerPage);
    const showingTo = Math.min(currentPage * itemsPerPage, total);
    const showingFrom = total === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;

    const handleSort = (sort) => {
        switch (sort) {
            case 'Alphabetical A-Z':
                return 'fields.recipeTitle';
            case 'Alphabetical Z-A':
                return '-fields.recipeTitle';
            case 'Most Recent':
                return '-sys.createdAt';
            case 'Oldest':
                return 'sys.createdAt';
            default:
                return 'fields.recipeTitle';
        }
    }
    useEffect(() => {
        window.scrollTo(0, 0);
        async function fetchData() {
            const field = `fields.${category}[match]`;
            const response = await client.getEntries({
                content_type: 'recipe',
                [field]: value,
                order: handleSort(sort),
                limit: itemsPerPage,
                skip: (currentPage - 1) * itemsPerPage,
            });        
            setData(response.items);
            setTotal(response.total);
        }
        if (category && value) {
            fetchData();
        }
    }, [category, value, sort, itemsPerPage, currentPage]);
    return (
        <div className="w-full">
            <title>Angie's Cookbook - Seach Results</title>
            <h2 className="font-display text-3xl mb-1">Search Results</h2>
            {value && <p className="text-sm text-stone-600 mb-6">for &ldquo;{value}&rdquo;</p>}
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
            <div className="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {data?.length > 0 ? (
                    data.map((recipe, index) => (
                        <RecipeCard key={index} data={recipe} />
                    ))
                ) : (
                    <p className="text-stone-500 mb-24">No recipes found.</p>
                )}
            </div>
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
    );
}
