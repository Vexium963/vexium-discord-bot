export default function MyHousePage() {
  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-5xl font-bold mb-4">🏠 My House</h1>
      <p className="text-xl opacity-90 mb-12">View and customize your home</p>

      <div className="card max-w-2xl mx-auto text-center py-12">
        <div className="text-6xl mb-4">🏠</div>
        <h2 className="text-2xl font-bold mb-4">No House Yet</h2>
        <p className="opacity-80 mb-6">
          Claim your FREE Studio Apartment to get started!
        </p>
        <a href="/houses" className="btn-primary inline-block">
          Browse Houses
        </a>
      </div>

      <div className="mt-12">
        <h3 className="text-2xl font-bold mb-6">Coming Soon:</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card">
            <div className="text-3xl mb-2">🎨</div>
            <h4 className="font-bold mb-2">Room Editor</h4>
            <p className="text-sm opacity-80">Drag-and-drop furniture placement on interactive grid</p>
          </div>
          <div className="card">
            <div className="text-3xl mb-2">🖼️</div>
            <h4 className="font-bold mb-2">Live Preview</h4>
            <p className="text-sm opacity-80">See your room rendered with all placed furniture</p>
          </div>
          <div className="card">
            <div className="text-3xl mb-2">🛋️</div>
            <h4 className="font-bold mb-2">Furniture Inventory</h4>
            <p className="text-sm opacity-80">Manage all your owned furniture items</p>
          </div>
          <div className="card">
            <div className="text-3xl mb-2">📸</div>
            <h4 className="font-bold mb-2">House Showcase</h4>
            <p className="text-sm opacity-80">Share screenshots and get votes from community</p>
          </div>
        </div>
      </div>
    </div>
  )
}
