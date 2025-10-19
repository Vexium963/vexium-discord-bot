export default function HomePage() {
  return (
    <div className="container mx-auto px-6 py-12">
      <div className="text-center mb-16">
        <h1 className="text-6xl font-bold mb-6">
          Welcome to Vexium Dashboard
        </h1>
        <p className="text-2xl opacity-90">
          Build your dream home & adopt amazing pets
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        <a href="/houses" className="card hover:scale-105 transition-transform">
          <div className="text-5xl mb-4">🏠</div>
          <h2 className="text-2xl font-bold mb-2">Houses</h2>
          <p className="opacity-80 mb-4">Browse 12 houses from FREE Studio to $15K Estate</p>
          <div className="text-vexium-primary font-semibold">View Houses →</div>
        </a>

        <a href="/furniture" className="card hover:scale-105 transition-transform">
          <div className="text-5xl mb-4">🛋️</div>
          <h2 className="text-2xl font-bold mb-2">Furniture</h2>
          <p className="opacity-80 mb-4">Explore 46 items with gameplay bonuses</p>
          <div className="text-vexium-primary font-semibold">Browse Furniture →</div>
        </a>

        <a href="/pets" className="card hover:scale-105 transition-transform">
          <div className="text-5xl mb-4">🐾</div>
          <h2 className="text-2xl font-bold mb-2">Pets</h2>
          <p className="opacity-80 mb-4">Adopt from 32 species including legendary pets</p>
          <div className="text-vexium-primary font-semibold">Adopt Pets →</div>
        </a>
      </div>

      <div className="mt-16 text-center">
        <div className="card max-w-2xl mx-auto">
          <h3 className="text-2xl font-bold mb-4">✨ Superior to Tatsu Bot</h3>
          <div className="grid grid-cols-2 gap-4 text-left">
            <div>
              <div className="text-vexium-primary font-semibold mb-1">FREE Entry</div>
              <div className="text-sm opacity-80">Studio Apartment is FREE!</div>
            </div>
            <div>
              <div className="text-vexium-primary font-semibold mb-1">Gameplay Bonuses</div>
              <div className="text-sm opacity-80">All items boost stats</div>
            </div>
            <div>
              <div className="text-vexium-primary font-semibold mb-1">Free-Form Grid</div>
              <div className="text-sm opacity-80">64x more flexibility</div>
            </div>
            <div>
              <div className="text-vexium-primary font-semibold mb-1">Fantasy Pets</div>
              <div className="text-sm opacity-80">Dragon, Phoenix, Unicorn</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
