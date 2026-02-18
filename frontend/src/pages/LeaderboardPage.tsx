import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLeaderboard } from '../api/leaderboard'
import type { GameSummary } from '../api/games'
import Spinner from '../components/Spinner'

type Tab = 'likes' | 'rating'

function RankRow({ rank, game }: { rank: number; game: GameSummary }) {
  return (
    <div className="flex items-center gap-4 bg-gray-800 rounded-lg p-3 hover:bg-gray-750 transition-colors">
      <span className={`text-lg font-bold w-8 text-center ${
        rank === 1 ? 'text-yellow-400' : rank === 2 ? 'text-gray-300' : rank === 3 ? 'text-amber-600' : 'text-gray-500'
      }`}>
        {rank <= 3 ? ['🥇','🥈','🥉'][rank-1] : `#${rank}`}
      </span>
      <div className="flex-1 min-w-0">
        <Link to={`/games/${game.game_id}`} className="font-semibold text-white hover:text-brand-400 transition-colors text-sm line-clamp-1">
          {game.title}
        </Link>
        <div className="flex gap-2 mt-0.5">
          <span className="text-xs text-gray-400">{game.genre}</span>
          {game.theme && <span className="text-xs text-gray-500">· {game.theme}</span>}
        </div>
      </div>
      <div className="text-right shrink-0">
        <span className="text-sm font-bold text-brand-400">
          {game.overall_score !== null ? `★ ${game.overall_score.toFixed(1)}` : '—'}
        </span>
        <p className="text-xs text-gray-400">❤ {game.likes_count}</p>
      </div>
    </div>
  )
}

export default function LeaderboardPage() {
  const [byLikes, setByLikes] = useState<GameSummary[]>([])
  const [byRating, setByRating] = useState<GameSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('rating')

  useEffect(() => {
    getLeaderboard()
      .then(res => {
        setByLikes(res.by_likes)
        setByRating(res.by_rating)
      })
      .catch(() => setError('Failed to load leaderboard'))
      .finally(() => setLoading(false))
  }, [])

  const current = tab === 'likes' ? byLikes : byRating

  const tabCls = (t: Tab) =>
    `px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
      tab === t
        ? 'bg-gray-800 text-white border-b-2 border-brand-500'
        : 'text-gray-400 hover:text-white'
    }`

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-white mb-6">Leaderboard</h1>

      <div className="flex gap-1 mb-0">
        <button className={tabCls('rating')} onClick={() => setTab('rating')}>Top Rated</button>
        <button className={tabCls('likes')} onClick={() => setTab('likes')}>Most Liked</button>
      </div>

      <div className="bg-gray-900 rounded-b-xl rounded-tr-xl p-4">
        {loading && <div className="flex justify-center py-10"><Spinner /></div>}
        {!loading && error && <p className="text-red-400 text-center py-6">{error}</p>}
        {!loading && !error && current.length === 0 && (
          <p className="text-gray-400 text-center py-6">No games yet</p>
        )}
        {!loading && !error && current.length > 0 && (
          <div className="space-y-2">
            {current.map((game, i) => (
              <RankRow key={game.game_id} rank={i + 1} game={game} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
