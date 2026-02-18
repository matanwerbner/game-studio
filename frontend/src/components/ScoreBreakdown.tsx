import type { EvaluationDetail } from '../api/games'

interface Props {
  evaluation: EvaluationDetail
}

const criteria: { key: keyof EvaluationDetail; label: string }[] = [
  { key: 'fun_score', label: 'Fun' },
  { key: 'playability', label: 'Playability' },
  { key: 'code_quality', label: 'Code Quality' },
  { key: 'originality', label: 'Originality' },
  { key: 'adherence_to_spec', label: 'Adherence' },
]

function ScoreBar({ value }: { value: number }) {
  const pct = (value / 10) * 100
  const color = value >= 7 ? 'bg-green-500' : value >= 5 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-700 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-300 w-6 text-right">{value.toFixed(1)}</span>
    </div>
  )
}

export default function ScoreBreakdown({ evaluation }: Props) {
  return (
    <div className="bg-gray-800 rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Evaluation</h3>
        <span className="text-xl font-bold text-brand-500">
          {evaluation.overall_score.toFixed(1)}
          <span className="text-sm text-gray-400">/10</span>
        </span>
      </div>
      {criteria.map(({ key, label }) => (
        <div key={key} className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-24 shrink-0">{label}</span>
          <ScoreBar value={evaluation[key] as number} />
        </div>
      ))}
      {evaluation.review && (
        <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-gray-700 italic">
          "{evaluation.review}"
        </p>
      )}
    </div>
  )
}
