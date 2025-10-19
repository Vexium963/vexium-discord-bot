import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'

interface Pet {
  id: number
  name: string
  category: string
  subcategory: string
  rarity: string
  base_price: string
  image_url_male: string
  image_url_female: string
  description: string
  base_bonuses: any
  evolves_at_level: number
  required_level: number
}

export default function PetsPage() {
  const { authenticated, user, refreshUser, login } = useAuth()
  const [pets, setPets] = useState<Pet[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [purchasing, setPurchasing] = useState<number | null>(null)

  useEffect(() => {
    axios.get('/api/pets')
      .then(res => {
        setPets(res.data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching pets:', err)
        setLoading(false)
      })
  }, [])

  const categories = ['all', ...new Set(pets.map(p => p.category))]
  const filtered = selectedCategory === 'all' 
    ? pets 
    : pets.filter(p => p.category === selectedCategory)

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-12 text-center">
        <div className="text-2xl">Loading pets...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-5xl font-bold mb-4">🐾 Pet Adoption Center</h1>
      <p className="text-xl opacity-90 mb-8">Adopt from 32 species - Including legendary Dragon, Phoenix & Unicorn!</p>

      <div className="flex gap-3 mb-8 flex-wrap">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              selectedCategory === cat
                ? 'bg-vexium-primary text-white'
                : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            {cat.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filtered.map(pet => (
          <div key={pet.id} className="card hover:scale-105 transition-transform">
            <div className="aspect-square bg-white/5 rounded-lg mb-3 flex items-center justify-center text-5xl">
              {pet.category === 'dogs' ? '🐕' :
               pet.category === 'cats' ? '🐱' :
               pet.category === 'birds' ? '🦜' :
               pet.category === 'reptiles' ? '🦎' :
               pet.category === 'aquatic' ? '🐠' : '🦊'}
            </div>
            <span className={`category-badge rarity-${pet.rarity} mb-2 inline-block`}>
              {pet.rarity}
            </span>
            <h3 className="font-bold mb-1">{pet.name}</h3>
            <p className="text-xs opacity-70 mb-3">{pet.description}</p>
            <div className="text-xs mb-3 space-y-1">
              {pet.base_bonuses && Object.keys(pet.base_bonuses).length > 0 && (
                <div className="bg-white/5 rounded p-2">
                  <div className="font-semibold mb-1">Bonuses:</div>
                  {pet.base_bonuses.vitalityDecay && Object.entries(pet.base_bonuses.vitalityDecay).map(([stat, val]: any) => (
                    <div key={stat} className="text-vexium-primary">
                      {val}% {stat} decay
                    </div>
                  ))}
                  {pet.base_bonuses.xpBoost && (
                    <div className="text-vexium-primary">
                      +{((pet.base_bonuses.xpBoost - 1) * 100).toFixed(0)}% XP
                    </div>
                  )}
                  {pet.base_bonuses.workPayout && (
                    <div className="text-vexium-primary">
                      +{((pet.base_bonuses.workPayout - 1) * 100).toFixed(0)}% Work
                    </div>
                  )}
                </div>
              )}
              {pet.evolves_at_level && (
                <div className="text-xs opacity-70">
                  Evolves at Level {pet.evolves_at_level}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-vexium-primary">
                ${parseFloat(pet.base_price).toLocaleString()}
              </span>
              <button 
                onClick={async () => {
                  if (!authenticated) {
                    login()
                    return
                  }
                  const numPrice = parseFloat(pet.base_price)
                  if ((user?.vexium_balance || 0) < numPrice) {
                    alert(`Need ${numPrice.toLocaleString()} VXM`)
                    return
                  }
                  setPurchasing(pet.id)
                  try {
                    await axios.post('/api/purchase/pet', { pet_id: pet.id, gender: 'male' })
                    alert('Pet adopted!')
                    await refreshUser()
                  } catch (error: any) {
                    alert(error.response?.data?.error || 'Adoption failed')
                  } finally {
                    setPurchasing(null)
                  }
                }}
                disabled={purchasing === pet.id}
                className="btn-secondary text-xs py-2 px-4 disabled:opacity-50"
              >
                {purchasing === pet.id ? 'Adopting...' : 'Adopt'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
