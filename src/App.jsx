import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from './pages/home';
import TopNav from './components/topnav';
import Footer from './components/footer';
import RecipePage from './pages/recipe';
import AllRecipes from './pages/all_recipe';
import ScrollToTop from './utils';
import SearchPage from './pages/search';
import { lazy, Suspense } from 'react';

const AdminPage = lazy(() => import('./pages/admin'));


import { Link } from 'react-router-dom';
function NotFound() {
  return (
    <div className="flex items-center justify-center px-6 py-24">
      <title>404 - Page Not Found</title>
      <div className="text-center">
        <h1 className="font-display text-6xl text-rustic mb-4">404</h1>
        <h2 className="text-2xl font-semibold mb-2">Page Not Found</h2>
        <p className="text-stone-600 mb-6">Sorry, the page you're looking for doesn't exist or has been moved.</p>
        <Link
          to="/"
          className="inline-flex items-center h-10 px-5 bg-rustic text-white font-medium rounded-lg hover:bg-rustic-dark transition-colors"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}


function App() {
  
    return (
        <BrowserRouter>
            <div className="min-h-screen flex flex-col">
                <TopNav />
                <ScrollToTop />
                <main className="flex-1 w-full max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-10">
                    <Routes>
                        <Route path='/' element={<Home />} />
                        <Route path="/recipes" element={<AllRecipes />} />
                        <Route path="/recipes/:uuid" element={<RecipePage />} />
                        <Route path="/recipes/all" element={<AllRecipes />} />
                        <Route path='/recipes/search' element={<SearchPage />} />
                        <Route path='/admin' element={<Suspense><AdminPage /></Suspense>} />
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </main>
                <Footer />
            </div>
        </BrowserRouter>
    );
}

export default App;
