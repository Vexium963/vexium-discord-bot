import { useEffect, useState } from 'react'
import axios from 'axios'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'

interface UserHouse {
  userHouse: {
    id: number
    house_id: number
  }
  house: {
    id: number
    name: string
    type: string
    price: string
    max_furniture_slots: number
    available_rooms: number
    description: string
  }
}

interface RoomFurniture {
  placement: {
    id: number
    grid_x: number
    grid_y: number
  }
  furniture: {
    id: number
    name: string
    category: string
    price: string
  }
}

interface FurnitureInventoryItem {
  inventory: {
    id: number
    furniture_id: number
  }
  furniture: {
    id: number
    name: string
    category: string
    price: string
  }
}

export default function MyHousePage() {
  const { authenticated, loading: authLoading } = useAuth()
  const [houses, setHouses] = useState<UserHouse[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null)
  const [selectedRoom, setSelectedRoom] = useState(1)
  const [roomFurniture, setRoomFurniture] = useState<RoomFurniture[]>([])
  const [inventory, setInventory] = useState<FurnitureInventoryItem[]>([])
  const [editMode, setEditMode] = useState(false)
  const [draggingItem, setDraggingItem] = useState<FurnitureInventoryItem | null>(null)

  useEffect(() => {
    if (!authLoading && authenticated) {
      fetchHouses()
      fetchInventory()
    } else if (!authLoading) {
      setLoading(false)
    }
  }, [authenticated, authLoading])

  useEffect(() => {
    if (selectedHouse !== null) {
      fetchRoomFurniture()
    }
  }, [selectedHouse, selectedRoom])

  const fetchHouses = async () => {
    try {
      const res = await axios.get('/api/user/houses')
      setHouses(res.data)
      if (res.data.length > 0) {
        setSelectedHouse(res.data[0].userHouse.id)
      }
      setLoading(false)
    } catch (err) {
      console.error('Error fetching houses:', err)
      setLoading(false)
    }
  }

  const fetchRoomFurniture = async () => {
    if (!selectedHouse) return
    try {
      const res = await axios.get(`/api/room/${selectedHouse}/${selectedRoom}`)
      setRoomFurniture(res.data)
    } catch (err) {
      console.error('Error fetching room furniture:', err)
    }
  }

  const fetchInventory = async () => {
    try {
      const res = await axios.get('/api/user/furniture')
      setInventory(res.data)
    } catch (err) {
      console.error('Error fetching furniture inventory:', err)
    }
  }

  const handleGridDrop = async (gridX: number, gridY: number) => {
    if (!draggingItem || !selectedHouse) return

    try {
      await axios.post('/api/room/furniture/place', {
        house_id: selectedHouse,
        room_number: selectedRoom,
        furniture_inventory_id: draggingItem.inventory.id,
        grid_x: gridX,
        grid_y: gridY
      })
      setDraggingItem(null)
      await fetchRoomFurniture()
      await fetchInventory()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to place furniture')
    }
  }

  const handleRemoveFurniture = async (placementId: number) => {
    if (!confirm('Remove this furniture from the room?')) return
    try {
      await axios.delete(`/api/room/furniture/remove/${placementId}`)
      await fetchRoomFurniture()
      await fetchInventory()
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to remove furniture')
    }
  }

  const getCategoryEmoji = (category: string) => {
    const map: {[key: string]: string} = {
      beds: '🛏️',
      chairs: '🪑',
      tables: '🪑',
      decorations: '🎨',
      lighting: '💡',
      storage: '📦',
      plants: '🪴',
      electronics: '📺',
      rugs: '🗺️'
    }
    return map[category] || '🪑'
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
        <p className="text-xl opacity-90 mb-12">Customize your home</p>

        <div className="card max-w-2xl mx-auto text-center py-12">
          <div className="text-6xl mb-4">🏠</div>
          <h2 className="text-2xl font-bold mb-4">No House Yet</h2>
          <p className="opacity-80 mb-6">
            Visit the Real Estate market to purchase your dream home!
          </p>
          <Link to="/houses" className="btn-primary inline-block">
            Browse Houses
          </Link>
        </div>
      </div>
    )
  }

  const currentHouse = houses.find(h => h.userHouse.id === selectedHouse)

  return (
    <div className="container mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-5xl font-bold mb-2">🏠 My House</h1>
          <p className="text-xl opacity-90">{currentHouse?.house.name}</p>
        </div>
        <button
          onClick={() => setEditMode(!editMode)}
          className={editMode ? 'btn-primary' : 'btn-secondary'}
        >
          {editMode ? '✓ Done Editing' : '✏️ Edit Room'}
        </button>
      </div>

      {currentHouse && currentHouse.house.available_rooms > 1 && (
        <div className="card mb-6">
          <h3 className="font-bold mb-3">Select Room:</h3>
          <div className="flex gap-2">
            {Array.from({ length: currentHouse.house.available_rooms }, (_, i) => (
              <button
                key={i + 1}
                onClick={() => setSelectedRoom(i + 1)}
                className={`px-4 py-2 rounded-lg ${
                  selectedRoom === i + 1
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                Room {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card">
            <h3 className="text-xl font-bold mb-4">Room Editor - Room {selectedRoom}</h3>
            <div className="bg-gradient-to-br from-purple-900/30 to-blue-900/30 p-4 rounded-lg">
              <div className="grid grid-cols-10 gap-1" style={{ aspectRatio: '1/1' }}>
                {Array.from({ length: 100 }, (_, i) => {
                  const gridX = i % 10
                  const gridY = Math.floor(i / 10)
                  const placedFurniture = roomFurniture.find(
                    rf => rf.placement.grid_x === gridX && rf.placement.grid_y === gridY
                  )

                  return (
                    <div
                      key={i}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleGridDrop(gridX, gridY)}
                      className={`
                        aspect-square rounded
                        ${placedFurniture 
                          ? 'bg-purple-500/50 cursor-pointer hover:bg-purple-500/70' 
                          : 'bg-white/10 hover:bg-white/20'
                        }
                        ${draggingItem ? 'border border-white/20' : ''}
                        flex items-center justify-center text-xs
                      `}
                      onClick={() => {
                        if (editMode && placedFurniture) {
                          handleRemoveFurniture(placedFurniture.placement.id)
                        }
                      }}
                      title={placedFurniture?.furniture.name}
                    >
                      {placedFurniture && getCategoryEmoji(placedFurniture.furniture.category)}
                    </div>
                  )
                })}
              </div>
            </div>
            <p className="text-xs opacity-70 mt-3 text-center">
              {editMode 
                ? 'Drag furniture from your inventory to place it. Click placed items to remove.' 
                : 'Enable Edit Mode to customize your room'}
            </p>
          </div>
        </div>

        <div>
          <div className="card max-h-[600px] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">Furniture Inventory</h3>
            {inventory.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">📦</div>
                <p className="opacity-70">No furniture yet</p>
                <Link to="/furniture" className="btn-secondary mt-4 inline-block text-sm">
                  Buy Furniture
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {inventory.map(item => (
                  <div
                    key={item.inventory.id}
                    draggable={editMode}
                    onDragStart={() => editMode && setDraggingItem(item)}
                    onDragEnd={() => setDraggingItem(null)}
                    className={`
                      p-3 bg-white/5 rounded-lg flex items-center gap-3
                      ${editMode ? 'cursor-grab active:cursor-grabbing' : ''}
                      ${draggingItem?.inventory.id === item.inventory.id ? 'opacity-50' : ''}
                    `}
                  >
                    <div className="text-2xl">
                      {getCategoryEmoji(item.furniture.category)}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-sm">{item.furniture.name}</div>
                      <div className="text-xs opacity-70">{item.furniture.category}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card mt-4">
            <h3 className="font-bold mb-2">Room Stats</h3>
            <div className="text-sm space-y-1 opacity-80">
              <div>Furniture Placed: {roomFurniture.length}</div>
              <div>Max Slots: {currentHouse?.house.max_furniture_slots}</div>
              <div>Available Rooms: {currentHouse?.house.available_rooms}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
