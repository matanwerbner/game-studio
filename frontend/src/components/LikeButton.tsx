import { useState } from 'react'
import { likeGame } from '../api/games'

interface Props {
  gameId: string
  initialCount: number
  initialLiked?: boolean
}

export default function LikeButton({ gameId, initialCount, initialLiked = false }: Props) {
  const [count, setCount] = useState(initialCount)
  const [liked, setLiked] = useState(initialLiked)
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    if (loading) return
    // Optimistic update
    setLiked(!liked)
    setCount(liked ? count - 1 : count + 1)
    setLoading(true)
    try {
      const res = await likeGame(gameId)
      setCount(res.likes_count)
      setLiked(res.liked)
    } catch {
      // Revert on error
      setLiked(liked)
      setCount(count)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
        liked
          ? 'bg-pink-600 text-white hover:bg-pink-700'
          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
      }`}
    >
      <span>{liked ? '❤️' : '🤍'}</span>
      <span>{count}</span>
    </button>
  )
}
