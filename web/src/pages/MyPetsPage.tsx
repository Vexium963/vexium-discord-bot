import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

interface UserPet {
  userPet: {
    id: number
    name: string
    gender: string
    level: number
    xp: number
    happiness: number
    hunger: number
    health: number
    energy: number
    cleanliness: number
  }
  species: {
    id: number
    name: string
    category: string
    rarity: string
    base_price: string
    description: string
  }
}

export default function MyPetsPage() {
  const { authenticated, loading: authLoading } = useAuth()
  const [pets, setPets] = useState<UserPet[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<{[key: number]: string | null}>({})

  const fetchPets = async () => {
    try {
      const res = await axios.get('/api/user/pets')
      setPets(res.data)
      setLoading(false)
    } catch (err) {
      console.error('Error fetching pets:', err)
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!authLoading && authenticated) {
      fetchPets()
    } else if (!authLoading) {
      setLoading(false)
    }
  }, [authenticated, authLoading])

  const handlePetAction = async (petId: number, action: string) => {
    setActionLoading({...actionLoading, [petId]: action})
    try {
      const res = await axios.post(`/api/pet/${petId}/${action}`)
      if (res.data.success) {
        await fetchPets()
        if (action === 'train' && res.data.leveledUp) {
          alert(`🎉 Your pet leveled up to Level ${res.data.pet.level}!`)
        }
      }
    } catch (error: any) {
      alert(error.response?.data?.error || `Failed to ${action} pet`)
    } finally {
      setActionLoading({...actionLoading, [petId]: null})
    }
  }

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
            Please login with Discord to view your pets
          </p>
        </div>
      </div>
    )
  }

  if (pets.length === 0) {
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
          <Link to="/pets" className="btn-primary inline-block">
            Browse Pets
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-6 py-12">
      <h1 className="text-5xl font-bold mb-4">🐾 My Pets</h1>
      <p className="text-xl opacity-90 mb-8">You have {pets.length} pet{pets.length > 1 ? 's' : ''}</p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pets.map(({ userPet, species }) => (
          <div key={userPet.id} className="card">
            <div className="aspect-square bg-white/5 rounded-lg mb-3 flex items-center justify-center text-6xl">
              {species.category === 'dogs' ? '🐕' :
               species.category === 'cats' ? '🐱' :
               species.category === 'birds' ? '🦜' :
               species.category === 'reptiles' ? '🦎' :
               species.category === 'aquatic' ? '🐠' : '🦊'}
            </div>
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-xl font-bold">{userPet.name}</h3>
                <p className="text-sm opacity-70">{species.name}</p>
              </div>
              <span className={`category-badge rarity-${species.rarity}`}>
                Lvl {userPet.level}
              </span>
            </div>
            
            <div className="space-y-2 text-sm mt-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span>❤️ Health</span>
                  <span>{userPet.health}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: `${userPet.health}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>😊 Happiness</span>
                  <span>{userPet.happiness}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div className="bg-yellow-500 h-2 rounded-full" style={{ width: `${userPet.happiness}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>🍖 Fullness</span>
                  <span>{100 - userPet.hunger}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: `${100 - userPet.hunger}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>⚡ Energy</span>
                  <span>{userPet.energy}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${userPet.energy}%` }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>🧼 Cleanliness</span>
                  <span>{userPet.cleanliness}%</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-2">
                  <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${userPet.cleanliness}%` }}></div>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button 
                onClick={() => handlePetAction(userPet.id, 'feed')}
                disabled={actionLoading[userPet.id] === 'feed'}
                className="btn-secondary text-xs py-2 disabled:opacity-50"
              >
                {actionLoading[userPet.id] === 'feed' ? '...' : '🍖 Feed'}
              </button>
              <button 
                onClick={() => handlePetAction(userPet.id, 'play')}
                disabled={actionLoading[userPet.id] === 'play'}
                className="btn-secondary text-xs py-2 disabled:opacity-50"
              >
                {actionLoading[userPet.id] === 'play' ? '...' : '🎾 Play'}
              </button>
              <button 
                onClick={() => handlePetAction(userPet.id, 'groom')}
                disabled={actionLoading[userPet.id] === 'groom'}
                className="btn-secondary text-xs py-2 disabled:opacity-50"
              >
                {actionLoading[userPet.id] === 'groom' ? '...' : '🧼 Groom'}
              </button>
              <button 
                onClick={() => handlePetAction(userPet.id, 'train')}
                disabled={actionLoading[userPet.id] === 'train'}
                className="btn-secondary text-xs py-2 disabled:opacity-50"
              >
                {actionLoading[userPet.id] === 'train' ? '...' : '🎓 Train'}
              </button>
            </div>

            <div className="mt-3 text-xs opacity-70 text-center">
              XP: {userPet.xp}/{userPet.level * 100}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 card p-8 text-center">
        <h3 className="text-2xl font-bold mb-4">✨ All Pet Care Features Live!</h3>
        <p className="opacity-80 mb-6">
          Feed, play, groom, and train your pets to keep them happy and healthy
        </p>
        <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto">
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-3xl mb-2">🧬</div>
            <div className="font-semibold">Breeding (Coming Soon)</div>
          </div>
          <div className="bg-white/5 rounded-lg p-4">
            <div className="text-3xl mb-2">🏆</div>
            <div className="font-semibold">Competitions (Coming Soon)</div>
          </div>
        </div>
      </div>
    </div>
  )
}
