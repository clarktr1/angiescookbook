import { Link } from 'react-router-dom'

export default function Footer(){
    return (
      <footer className="border-t border-chestnut/40 py-8">
        <div className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center gap-2">
          <h2 className="font-display text-lg">Angie's Cookbook</h2>
          <p className="text-xs text-stone-500">&copy; {new Date().getFullYear()} Angie's Cookbook. All rights reserved.</p>
        </div>
      </footer>
    );
  };
  
  
