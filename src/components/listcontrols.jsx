const selectClass = "h-10 rounded-lg border border-chestnut/60 bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-rustic/60";
const buttonClass = "h-10 px-4 rounded-lg border border-chestnut/60 bg-white text-sm font-medium hover:bg-chestnut/20 transition-colors disabled:opacity-40 disabled:pointer-events-none";

const SORT_OPTIONS = ['Alphabetical A-Z', 'Alphabetical Z-A', 'Most Recent', 'Oldest'];

export function ListToolbar({ showingFrom, showingTo, total, itemsPerPage, onItemsPerPageChange, sort, onSortChange }) {
  return (
    <div className="flex flex-col sm:flex-row justify-between sm:items-center w-full mb-6 gap-3">
      <div className="text-sm text-stone-600">
        Showing <span className="font-medium text-stone-800">{showingFrom}–{showingTo}</span> of {total}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
        <label htmlFor="itemsPerPage">Per page</label>
        <select
          id="itemsPerPage"
          value={itemsPerPage}
          onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
          className={selectClass}
        >
          {[12, 24, 36].map((num) => (
            <option key={num} value={num}>{num}</option>
          ))}
        </select>
        <label htmlFor="sort" className="ml-2">Sort by</label>
        <select
          id="sort"
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
          className={selectClass}
        >
          {SORT_OPTIONS.map((val) => (
            <option key={val} value={val}>{val}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function Pagination({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex justify-center items-center gap-3 mt-10">
      <button
        onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
        disabled={currentPage === 1}
        className={buttonClass}
      >
        Prev
      </button>
      <span className="text-sm text-stone-600">
        Page <span className="font-medium text-stone-800">{currentPage}</span> of {totalPages}
      </span>
      <button
        onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
        disabled={currentPage === totalPages}
        className={buttonClass}
      >
        Next
      </button>
    </div>
  );
}
