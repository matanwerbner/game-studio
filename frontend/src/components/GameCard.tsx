import { Link } from 'react-router-dom'
import type { GameSummary } from '../api/games'
import LikeButton from './LikeButton'

interface Props {
  game: GameSummary
}

export default function GameCard({ game }: Props) {
  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-brand-500 transition-all group flex flex-col">
      {/* Thumbnail placeholder */}
      <div className="h-36 bg-gradient-to-br from-brand-900 to-gray-900 flex items-center justify-center">
        <span className="text-5xl opacity-70">🎮</span>
      </div>

      <div className="p-4 flex flex-col flex-1 gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold text-white leading-tight group-hover:text-brand-400 transition-colors line-clamp-1">
            {game.title}
          </h3>
          {game.overall_score !== null && (
            <span className="shrink-0 text-xs font-bold bg-brand-900 text-brand-400 px-2 py-0.5 rounded-full">
              ★ {game.overall_score.toFixed(1)}
            </span>
          )}
        </div>

        <p className="text-xs text-gray-400 line-clamp-2 flex-1">{game.description}</p>

        <div className="flex flex-wrap gap-1">
          <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">{game.genre}</span>
          {game.theme && (
            <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">{game.theme}</span>
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <LikeButton gameId={game.game_id} initialCount={game.likes_count} />
          <div className="flex gap-2">
            <Link
              to={`/games/${game.game_id}`}
              className="text-xs text-brand-400 hover:text-brand-300 transition-colors"
            >
              Details
            </Link>
            <Link
              to={`/games/${game.game_id}/play`}
              className="text-xs bg-brand-600 text-white px-2.5 py-1 rounded hover:bg-brand-700 transition-colors"
            >
              Play →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
