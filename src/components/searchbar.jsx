import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SearchBar() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('recipeTitle');
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const handleSearch = (event) => {
    event.preventDefault();
    if (!search.trim()) {
      navigate('/recipes/all');
      return;
    }
    navigate(`/recipes/search?category=${category}&value=${search}`);
    setSearch('');
    inputRef.current.blur();
  };

  // Press "/" anywhere (outside a text field) to jump to search.
  useEffect(() => {
    const handleShortcut = (event) => {
      const tag = event.target.tagName;
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && !event.target.isContentEditable) {
        event.preventDefault();
        inputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const handleClear = () => {
    setSearch('');
    inputRef.current.focus();
  };

  return (
    <form
      role="search"
      onSubmit={handleSearch}
      className="flex h-10 w-full md:w-80 items-center rounded-full bg-white pl-3.5 shadow-sm ring-1 ring-chestnut/60 transition focus-within:ring-2 focus-within:ring-rustic/60 focus-within:shadow-md"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="w-4 h-4 shrink-0 text-stone-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>

      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        aria-label="Search recipes"
        placeholder="Search recipes…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
        className="peer flex-1 min-w-0 h-full bg-transparent px-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
      />

      {search ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="flex items-center justify-center w-6 h-6 mr-1 shrink-0 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      ) : (
        <kbd className="hidden md:inline-flex md:peer-focus:hidden items-center justify-center w-5 h-5 mr-1.5 shrink-0 rounded border border-stone-300 bg-stone-50 font-sans text-[11px] text-stone-500">
          /
        </kbd>
      )}

      <span className="w-px h-5 shrink-0 bg-chestnut/40" aria-hidden="true" />

      <div className="relative h-full shrink-0">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Search by"
          className="h-full appearance-none cursor-pointer rounded-r-full bg-transparent pl-3 pr-7 text-sm font-medium text-stone-600 hover:text-rustic focus:outline-none focus-visible:text-rustic"
        >
          <option value="recipeTitle">Title</option>
          <option value="recipeCategory">Category</option>
          <option value="recipeTags">Tags</option>
        </select>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
    </form>
  );
}
