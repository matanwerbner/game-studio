import { useParams, Link } from 'react-router-dom'

export default function GamePlayerPage() {
  const { id } = useParams<{ id: string }>()

  return (
    <div className="flex flex-col h-screen bg-gray-950">
      <div className="flex items-center gap-4 px-4 py-2 bg-gray-900 border-b border-gray-800 shrink-0">
        <Link to={`/games/${id}`} className="text-sm text-brand-400 hover:text-brand-300">
          ← Details
        </Link>
        <Link to="/" className="text-sm text-gray-400 hover:text-white">
          Browse
        </Link>
      </div>
      <iframe
        src={`/games/${id}/index.html`}
        sandbox="allow-scripts allow-same-origin"
        className="flex-1 w-full border-0 bg-white"
        title="Game Player"
      />
    </div>
  )
}
