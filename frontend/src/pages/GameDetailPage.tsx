import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getGame } from '../api/games'
import type { GameDetail } from '../api/games'
import LikeButton from '../components/LikeButton'
import ScoreBreakdown from '../components/ScoreBreakdown'
import Spinner from '../components/Spinner'

export default function GameDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [game, setGame] = useState<GameDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    setLoading(true)
    getGame(id)
      .then(setGame)
      .catch(() => setError('Game not found'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="flex justify-center py-20"><Spinner size="lg" /></div>
  )

  if (error || !game) return (
    <div className="text-center py-20 text-red-400">{error || 'Not found'}</div>
  )

  const mechanics = (game.spec?.gameplay_mechanics as string[] | undefined) ?? []

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link to="/" className="text-sm text-brand-400 hover:text-brand-300 mb-4 inline-block">
        ← Back to Browse
      </Link>

      <div className="bg-gray-800 rounded-xl p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{game.title}</h1>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">{game.genre}</span>
              {game.theme && (
                <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">{game.theme}</span>
              )}
              <span className="text-xs text-gray-500">
                {new Date(game.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
          <LikeButton gameId={game.game_id} initialCount={game.likes_count} />
        </div>

        <p className="text-gray-300 mb-4">{game.description}</p>

        {mechanics.length > 0 && (
          <div className="mb-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Mechanics</h3>
            <div className="flex flex-wrap gap-1.5">
              {mechanics.map((m, i) => (
                <span key={i} className="text-xs bg-brand-900 text-brand-300 px-2 py-0.5 rounded">{m}</span>
              ))}
            </div>
          </div>
        )}

        <Link
          to={`/games/${game.game_id}/play`}
          className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white font-semibold px-5 py-2 rounded-lg transition-colors"
        >
          ▶ Play Now
        </Link>
      </div>

      {game.evaluation && (
        <ScoreBreakdown evaluation={game.evaluation} />
      )}

      {!game.evaluation && (
        <div className="bg-gray-800 rounded-xl p-4 text-gray-400 text-sm text-center">
          Evaluation not yet available
        </div>
      )}
    </div>
  )
}
