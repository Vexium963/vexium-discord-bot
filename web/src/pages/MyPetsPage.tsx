export default function MyPetsPage() {
  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-5xl font-bold mb-4">🐾 My Pets</h1>
      <p className="text-xl opacity-90 mb-12">Manage your adopted pets</p>

      <div className="card max-w-2xl mx-auto text-center py-12">
        <div className="text-6xl mb-4">🐾</div>
        <h2 className="text-2xl font-bold mb-4">No Pets Yet</h2>
        <p className="opacity-80 mb-6">
          Visit the Pet Adoption Center to find your perfect companion!
        </p>
        <a href="/pets" className="btn-primary inline-block">
          Browse Pets
        </a>
      </div>

      <div className="mt-12">
        <h3 className="text-2xl font-bold mb-6">Coming Soon:</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card">
            <div className="text-3xl mb-2">❤️</div>
            <h4 className="font-bold mb-2">Pet Care</h4>
            <p className="text-sm opacity-80">Feed, play, groom, and train your pets with one click</p>
          </div>
          <div className="card">
            <div className="text-3xl mb-2">📊</div>
            <h4 className="font-bold mb-2">Stats Tracking</h4>
            <p className="text-sm opacity-80">Monitor hunger, happiness, health, energy, cleanliness</p>
          </div>
          <div className="card">
            <div className="text-3xl mb-2">🧬</div>
            <h4 className="font-bold mb-2">Breeding</h4>
            <p className="text-sm opacity-80">Breed pets with genetics system and evolution chains</p>
          </div>
          <div className="card">
            <div className="text-3xl mb-2">🏆</div>
            <h4 className="font-bold mb-2">Competitions</h4>
            <p className="text-sm opacity-80">Compete with other pets and earn rewards</p>
          </div>
        </div>
      </div>
    </div>
  )
}
