interface Props {
  page: number
  pages: number
  onPageChange: (p: number) => void
}

export default function Pagination({ page, pages, onPageChange }: Props) {
  if (pages <= 1) return null
  const btnCls = (active: boolean) =>
    `px-3 py-1 rounded text-sm transition-colors ${
      active
        ? 'bg-brand-600 text-white'
        : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
    }`

  const pageNums: number[] = []
  const start = Math.max(1, page - 2)
  const end = Math.min(pages, page + 2)
  for (let i = start; i <= end; i++) pageNums.push(i)

  return (
    <div className="flex items-center justify-center gap-1 py-4">
      <button className={btnCls(false)} onClick={() => onPageChange(page - 1)} disabled={page === 1}>
        ←
      </button>
      {start > 1 && <span className="text-gray-600 px-1">…</span>}
      {pageNums.map(p => (
        <button key={p} className={btnCls(p === page)} onClick={() => onPageChange(p)}>
          {p}
        </button>
      ))}
      {end < pages && <span className="text-gray-600 px-1">…</span>}
      <button className={btnCls(false)} onClick={() => onPageChange(page + 1)} disabled={page === pages}>
        →
      </button>
    </div>
  )
}
