interface Props {
  genres: string[]
  themes: string[]
  genre: string
  theme: string
  sort: string
  onGenreChange: (v: string) => void
  onThemeChange: (v: string) => void
  onSortChange: (v: string) => void
  onReset: () => void
}

export default function FilterBar({
  genres, themes, genre, theme, sort,
  onGenreChange, onThemeChange, onSortChange, onReset,
}: Props) {
  const selectCls = "bg-gray-800 border border-gray-700 text-gray-200 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-brand-500"

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <select className={selectCls} value={genre} onChange={e => onGenreChange(e.target.value)}>
        <option value="">All Genres</option>
        {genres.map(g => <option key={g} value={g}>{g}</option>)}
      </select>

      <select className={selectCls} value={theme} onChange={e => onThemeChange(e.target.value)}>
        <option value="">All Themes</option>
        {themes.map(t => <option key={t} value={t}>{t}</option>)}
      </select>

      <select className={selectCls} value={sort} onChange={e => onSortChange(e.target.value)}>
        <option value="created_at">Newest</option>
        <option value="rating">Top Rated</option>
        <option value="likes">Most Liked</option>
      </select>

      {(genre || theme || sort !== 'created_at') && (
        <button
          onClick={onReset}
          className="text-xs text-gray-400 hover:text-white underline"
        >
          Reset
        </button>
      )}
    </div>
  )
}
