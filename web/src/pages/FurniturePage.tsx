import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'

interface Furniture {
  id: number
  name: string
  category: string
  subcategory: string
  image_url: string
  price: string
  size: string
  rarity: string
  bonuses: any
  description: string
  required_level: number
}

export default function FurniturePage() {
  const { authenticated, user, refreshUser, login } = useAuth()
  const [furniture, setFurniture] = useState<Furniture[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [purchasing, setPurchasing] = useState<number | null>(null)

  useEffect(() => {
    axios.get('/api/furniture')
      .then(res => {
        setFurniture(res.data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching furniture:', err)
        setLoading(false)
      })
  }, [])

  const categories = ['all', ...new Set(furniture.map(f => f.category))]
  const filtered = selectedCategory === 'all' 
    ? furniture 
    : furniture.filter(f => f.category === selectedCategory)

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-12 text-center">
        <div className="text-2xl">Loading furniture...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-5xl font-bold mb-4">🛋️ Furniture Store</h1>
      <p className="text-xl opacity-90 mb-8">Browse 46 items - All with gameplay bonuses!</p>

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
            {cat.replace('_', ' ').toUpperCase()}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filtered.map(item => (
          <div key={item.id} className="card hover:scale-105 transition-transform">
            <div className="aspect-square bg-white/5 rounded-lg mb-3 flex items-center justify-center text-5xl">
              {item.category === 'flooring' ? '🪵' :
               item.category === 'wallpaper' ? '🖼️' :
               item.category === 'lighting' ? '💡' :
               item.category === 'wall_furniture' ? '🎨' :
               item.category === 'decorations' ? '🌿' : '🛋️'}
            </div>
            <span className={`category-badge rarity-${item.rarity} mb-2 inline-block`}>
              {item.rarity}
            </span>
            <h3 className="font-bold mb-1 text-sm">{item.name}</h3>
            <p className="text-xs opacity-70 mb-3">{item.description}</p>
            <div className="text-xs mb-3 space-y-1">
              {item.bonuses && Object.keys(item.bonuses).length > 0 && (
                <div className="bg-white/5 rounded p-2">
                  <div className="font-semibold mb-1">Bonuses:</div>
                  {item.bonuses.vitalityRegen && Object.entries(item.bonuses.vitalityRegen).map(([stat, val]: any) => (
                    <div key={stat} className="text-vexium-primary">
                      +{val}% {stat} regen
                    </div>
                  ))}
                  {item.bonuses.xpBoost && (
                    <div className="text-vexium-primary">
                      +{((item.bonuses.xpBoost - 1) * 100).toFixed(0)}% XP
                    </div>
                  )}
                  {item.bonuses.workPayout && (
                    <div className="text-vexium-primary">
                      +{((item.bonuses.workPayout - 1) * 100).toFixed(0)}% Work Payout
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-vexium-primary">
                ${parseFloat(item.price).toLocaleString()}
              </span>
              <button 
                onClick={async () => {
                  if (!authenticated) {
                    login()
                    return
                  }
                  const numPrice = parseFloat(item.price)
                  if ((user?.vexium_balance || 0) < numPrice) {
                    alert(`Need ${numPrice.toLocaleString()} VXM`)
                    return
                  }
                  setPurchasing(item.id)
                  try {
                    await axios.post('/api/purchase/furniture', { furniture_id: item.id })
                    alert('Furniture purchased!')
                    await refreshUser()
                  } catch (error: any) {
                    alert(error.response?.data?.error || 'Purchase failed')
                  } finally {
                    setPurchasing(null)
                  }
                }}
                disabled={purchasing === item.id}
                className="btn-secondary text-xs py-2 px-4 disabled:opacity-50"
              >
                {purchasing === item.id ? 'Buying...' : 'Buy'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
