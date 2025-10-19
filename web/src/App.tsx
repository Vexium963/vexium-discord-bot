import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import HomePage from './pages/HomePage'
import HousesPage from './pages/HousesPage'
import FurniturePage from './pages/FurniturePage'
import PetsPage from './pages/PetsPage'
import MyHousePage from './pages/MyHousePage'
import MyPetsPage from './pages/MyPetsPage'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen">
        <nav className="bg-white/10 backdrop-blur-lg border-b border-white/20 sticky top-0 z-50">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <Link to="/" className="text-2xl font-bold">
                🏠 Vexium Dashboard
              </Link>
              <div className="flex gap-6">
                <Link to="/houses" className="hover:text-vexium-primary transition-colors">
                  Houses
                </Link>
                <Link to="/furniture" className="hover:text-vexium-primary transition-colors">
                  Furniture
                </Link>
                <Link to="/pets" className="hover:text-vexium-primary transition-colors">
                  Pets
                </Link>
                <Link to="/my-house" className="hover:text-vexium-primary transition-colors">
                  My House
                </Link>
                <Link to="/my-pets" className="hover:text-vexium-primary transition-colors">
                  My Pets
                </Link>
              </div>
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/houses" element={<HousesPage />} />
          <Route path="/furniture" element={<FurniturePage />} />
          <Route path="/pets" element={<PetsPage />} />
          <Route path="/my-house" element={<MyHousePage />} />
          <Route path="/my-pets" element={<MyPetsPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App
