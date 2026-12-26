import leaf from '../assets/leaf-96.png'
import { Link, NavLink } from 'react-router-dom'
import SearchBar from './searchbar'

const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        isActive ? 'text-rustic bg-chestnut/30' : 'text-stone-700 hover:text-rustic hover:bg-chestnut/20'
    }`

export default function TopNav() {
    return(
        <header className="sticky top-0 z-10 bg-cream/90 backdrop-blur border-b border-chestnut/40">
            <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link to='/' className="flex items-center gap-2 mr-auto">
                    <img src={leaf} alt="" width="48" height="48" className="w-12 h-12" />
                    <span className="font-display text-xl text-stone-800">Angie&apos;s Cookbook</span>
                </Link>
                <nav className="flex items-center gap-1">
                    <NavLink to='/' end className={navLinkClass}>Home</NavLink>
                    <NavLink to='/recipes/all' className={navLinkClass}>Recipes</NavLink>
                </nav>
                <div className="w-full md:w-auto">
                    <SearchBar />
                </div>
            </div>
        </header>
    )
}
