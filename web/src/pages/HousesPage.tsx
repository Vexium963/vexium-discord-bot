import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'

interface House {
  id: number
  name: string
  tier: string
  price: string
  rooms: number
  grid_size: number
  image_url: string
  description: string
  required_level: number
}

export default function HousesPage() {
  const { authenticated, user, refreshUser, login } = useAuth()
  const [houses, setHouses] = useState<House[]>([])
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState<number | null>(null)

  useEffect(() => {
    axios.get('/api/houses')
      .then(res => {
        setHouses(res.data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching houses:', err)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-12 text-center">
        <div className="text-2xl">Loading houses...</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-5xl font-bold mb-4">🏠 Browse Houses</h1>
      <p className="text-xl opacity-90 mb-12">Choose from 12 houses - FREE Studio to $15,000 Estate</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {houses.map(house => (
          <div key={house.id} className="card hover:scale-105 transition-transform">
            <div className="aspect-video bg-white/5 rounded-lg mb-4 flex items-center justify-center text-6xl">
              🏠
            </div>
            <div className="flex items-start justify-between mb-2">
              <h3 className="text-2xl font-bold">{house.name}</h3>
              <span className={`category-badge ${house.tier === 'starter' ? 'rarity-common' : house.tier === 'mid' ? 'rarity-uncommon' : house.tier === 'premium' ? 'rarity-rare' : 'rarity-epic'}`}>
                {house.tier}
              </span>
            </div>
            <p className="opacity-80 mb-4 text-sm">{house.description}</p>
            <div className="grid grid-cols-2 gap-3 text-sm mb-4">
              <div>
                <div className="opacity-60">Rooms</div>
                <div className="font-semibold">{house.rooms}</div>
              </div>
              <div>
                <div className="opacity-60">Grid Size</div>
                <div className="font-semibold">{house.grid_size}x{house.grid_size}</div>
              </div>
              <div>
                <div className="opacity-60">Level Required</div>
                <div className="font-semibold">Level {house.required_level}</div>
              </div>
              <div>
                <div className="opacity-60">Price</div>
                <div className="font-semibold text-vexium-primary">
                  {parseFloat(house.price) === 0 ? 'FREE' : `$${parseFloat(house.price).toLocaleString()}`}
                </div>
              </div>
            </div>
            <button 
              onClick={async () => {
                if (!authenticated) {
                  login()
                  return
                }
                const numPrice = parseFloat(house.price)
                if ((user?.vexium_balance || 0) < numPrice) {
                  alert(`Need ${numPrice.toLocaleString()} VXM (you have ${user?.vexium_balance?.toLocaleString() || 0})`)
                  return
                }
                setPurchasing(house.id)
                try {
                  await axios.post('/api/purchase/house', { house_id: house.id })
                  alert('House purchased!')
                  await refreshUser()
                } catch (error: any) {
                  alert(error.response?.data?.error || 'Purchase failed')
                } finally {
                  setPurchasing(null)
                }
              }}
              disabled={purchasing === house.id}
              className="btn-primary w-full disabled:opacity-50"
            >
              {purchasing === house.id ? 'Buying...' : parseFloat(house.price) === 0 ? 'Claim FREE' : 'Purchase'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
