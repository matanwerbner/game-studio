import { useEffect, useState } from 'react'
import { listGames, listGenres, listThemes } from '../api/games'
import type { GameSummary } from '../api/games'
import FilterBar from '../components/FilterBar'
import GameCard from '../components/GameCard'
import Pagination from '../components/Pagination'
import Spinner from '../components/Spinner'

export default function BrowsePage() {
  const [games, setGames] = useState<GameSummary[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [genres, setGenres] = useState<string[]>([])
  const [themes, setThemes] = useState<string[]>([])
  const [genre, setGenre] = useState('')
  const [theme, setTheme] = useState('')
  const [sort, setSort] = useState('created_at')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    listGenres().then(setGenres).catch(() => {})
    listThemes().then(setThemes).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    setError('')
    listGames({ genre: genre || undefined, theme: theme || undefined, sort: sort as 'likes' | 'rating' | 'created_at', page, page_size: 12 })
      .then(res => {
        setGames(res.games)
        setTotal(res.total)
        setPages(res.pages)
      })
      .catch(() => setError('Failed to load games'))
      .finally(() => setLoading(false))
  }, [genre, theme, sort, page])

  function handleReset() {
    setGenre('')
    setTheme('')
    setSort('created_at')
    setPage(1)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Browse Games</h1>
        <span className="text-sm text-gray-400">{total} game{total !== 1 ? 's' : ''}</span>
      </div>

      <div className="mb-6">
        <FilterBar
          genres={genres}
          themes={themes}
          genre={genre}
          theme={theme}
          sort={sort}
          onGenreChange={v => { setGenre(v); setPage(1) }}
          onThemeChange={v => { setTheme(v); setPage(1) }}
          onSortChange={v => { setSort(v); setPage(1) }}
          onReset={handleReset}
        />
      </div>

      {loading && (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      )}

      {!loading && error && (
        <p className="text-center text-red-400 py-10">{error}</p>
      )}

      {!loading && !error && games.length === 0 && (
        <div className="text-center py-20">
          <p className="text-gray-400 text-lg">No games yet.</p>
          <p className="text-gray-500 text-sm mt-2">
            Go to the <a href="/admin" className="text-brand-400 underline">Admin</a> page to generate the first game.
          </p>
        </div>
      )}

      {!loading && !error && games.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {games.map(game => <GameCard key={game.game_id} game={game} />)}
          </div>
          <Pagination page={page} pages={pages} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
