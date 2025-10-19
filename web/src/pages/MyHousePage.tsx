import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

interface UserHouse {
  userHouse: any
  house: {
    id: number
    name: string
    type: string
    price: string
    image_url: string
    description: string
    rooms: number
    max_furniture_slots: number
  }
}

interface UserFurniture {
  inventory: any
  item: {
    id: number
    name: string
    category: string
    price: string
    size: string
    rarity: string
  }
}

export default function MyHousePage() {
  const { authenticated, loading: authLoading } = useAuth()
  const [houses, setHouses] = useState<UserHouse[]>([])
  const [furniture, setFurniture] = useState<UserFurniture[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && authenticated) {
      Promise.all([
        axios.get('/api/user/houses'),
        axios.get('/api/user/furniture')
      ])
      .then(([housesRes, furnitureRes]) => {
        setHouses(housesRes.data)
        setFurniture(furnitureRes.data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching data:', err)
        setLoading(false)
      })
    } else if (!authLoading) {
      setLoading(false)
    }
  }, [authenticated, authLoading])

  if (authLoading || loading) {
    return (
      <div className="container mx-auto px-6 py-12 text-center">
        <div className="text-2xl">Loading...</div>
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="container mx-auto px-6 py-12">
        <div className="card max-w-2xl mx-auto text-center py-12">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-2xl font-bold mb-4">Login Required</h2>
          <p className="opacity-80 mb-6">
            Please login with Discord to view your houses
          </p>
        </div>
      </div>
    )
  }

  if (houses.length === 0) {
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
          <Link to="/houses" className="btn-primary inline-block">
            Browse Houses
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-5xl font-bold mb-4">🏠 My Houses</h1>
      <p className="text-xl opacity-90 mb-8">You own {houses.length} house{houses.length > 1 ? 's' : ''}</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {houses.map(({ house }) => (
          <div key={house.id} className="card">
            <div className="aspect-video bg-white/5 rounded-lg mb-3 flex items-center justify-center text-6xl">
              {house.type === 'apartment' ? '🏢' : house.type === 'house' ? '🏡' : '🏰'}
            </div>
            <h3 className="text-xl font-bold mb-2">{house.name}</h3>
            <p className="text-sm opacity-70 mb-3">{house.description}</p>
            <div className="text-xs space-y-1">
              <div>🚪 {house.rooms} Rooms</div>
              <div>🛋️ {house.max_furniture_slots} Furniture Slots</div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="text-3xl font-bold mb-6">🛋️ My Furniture ({furniture.length} items)</h2>
      {furniture.length > 0 ? (
        <div className="grid md:grid-cols-3 lg:grid-cols-5 gap-4">
          {furniture.map(({ item, inventory }) => (
            <div key={inventory.id} className="card">
              <div className="aspect-square bg-white/5 rounded-lg mb-2 flex items-center justify-center text-3xl">
                🛋️
              </div>
              <h4 className="font-bold text-sm mb-1">{item.name}</h4>
              <span className={`category-badge rarity-${item.rarity} text-xs`}>
                {item.rarity}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-8">
          <p className="opacity-70 mb-4">No furniture yet</p>
          <Link to="/furniture" className="btn-secondary inline-block">
            Browse Furniture
          </Link>
        </div>
      )}

      <div className="mt-12 card p-8 text-center">
        <h3 className="text-2xl font-bold mb-4">🎨 Room Editor Coming Soon!</h3>
        <p className="opacity-80 mb-6">
          Interactive drag-and-drop furniture placement, live room preview, and more
        </p>
        <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto">
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-3xl mb-2">🎨</div>
            <div className="font-semibold">Room Editor</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-3xl mb-2">🖼️</div>
            <div className="font-semibold">Live Preview</div>
          </div>
        </div>
      </div>
    </div>
  )
}
