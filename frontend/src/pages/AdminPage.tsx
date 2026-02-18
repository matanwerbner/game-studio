import { useEffect, useRef, useState } from 'react'
import { triggerGenerate, getJob, getSchedule, updateSchedule, getLogs } from '../api/admin'
import type { JobStatus, ScheduleStatus } from '../api/admin'
import Spinner from '../components/Spinner'

const STEPS = ['product', 'builder', 'evaluator']
const STEP_LABELS: Record<string, string> = {
  product: '🔍 Product Agent — researching game ideas',
  builder: '🔨 Builder Agent — generating game HTML',
  evaluator: '⭐ Evaluator Agent — scoring the game',
}

function StepTimeline({ job }: { job: JobStatus }) {
  const isComplete = (step: string) => job.steps.includes(step)
  const isActive = (step: string) => {
    const idx = STEPS.indexOf(step)
    const prevDone = idx === 0 || isComplete(STEPS[idx - 1])
    return prevDone && !isComplete(step) && job.status === 'running'
  }

  return (
    <div className="space-y-2">
      {STEPS.map(step => {
        const done = isComplete(step)
        const active = isActive(step)
        return (
          <div key={step} className={`flex items-center gap-3 p-3 rounded-lg ${
            done ? 'bg-green-900/30 border border-green-700' :
            active ? 'bg-brand-900/30 border border-brand-700' :
            'bg-gray-800 border border-gray-700'
          }`}>
            <span className="text-lg">
              {done ? '✅' : active ? <Spinner size="sm" /> : '⏳'}
            </span>
            <span className={`text-sm ${done ? 'text-green-300' : active ? 'text-brand-300' : 'text-gray-400'}`}>
              {STEP_LABELS[step]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function LogViewer() {
  const [logs, setLogs] = useState<string[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fetch = () => getLogs(100).then(setLogs).catch(() => {})
    fetch()
    const id = setInterval(fetch, 3000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const getLineColor = (line: string) => {
    if (line.includes('[ERROR]') || line.includes('[CRITICAL]')) return 'text-red-400'
    if (line.includes('[WARNING]')) return 'text-yellow-400'
    if (line.includes('pipeline') || line.includes('agent') || line.includes('Agent')) return 'text-brand-300'
    if (line.includes('completed') || line.includes('done') || line.includes('✓')) return 'text-green-400'
    return 'text-gray-400'
  }

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-700 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
        <h2 className="text-sm font-semibold text-white">Live Logs</h2>
        <span className="text-xs text-gray-500">auto-refreshes every 3s</span>
      </div>
      <div className="h-72 overflow-y-auto p-3 font-mono text-xs space-y-0.5">
        {logs.length === 0 && (
          <p className="text-gray-600 italic">No logs yet…</p>
        )}
        {logs.map((line, i) => (
          <div key={i} className={getLineColor(line)}>
            {line}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}

export default function AdminPage() {
  const [job, setJob] = useState<JobStatus | null>(null)
  const [schedule, setSchedule] = useState<ScheduleStatus | null>(null)
  const [newHours, setNewHours] = useState(6)
  const [triggering, setTriggering] = useState(false)
  const [schedLoading, setSchedLoading] = useState(false)
  const [message, setMessage] = useState('')
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    getSchedule().then(s => {
      setSchedule(s)
      setNewHours(s.interval_hours)
    }).catch(() => {})
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [])

  function startPolling(jobId: string) {
    if (pollRef.current) clearInterval(pollRef.current)
    pollRef.current = setInterval(async () => {
      try {
        const j = await getJob(jobId)
        setJob(j)
        if (j.status === 'completed' || j.status === 'failed') {
          clearInterval(pollRef.current!)
          pollRef.current = null
          getSchedule().then(setSchedule).catch(() => {})
        }
      } catch { /* ignore */ }
    }, 3000)
  }

  async function handleTrigger() {
    setTriggering(true)
    setMessage('')
    try {
      const res = await triggerGenerate()
      const initial: JobStatus = {
        job_id: res.job_id,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        game_id: null,
        steps: [],
        error: null,
      }
      setJob(initial)
      startPolling(res.job_id)
    } catch {
      setMessage('Failed to trigger pipeline')
    } finally {
      setTriggering(false)
    }
  }

  async function handleScheduleUpdate() {
    setSchedLoading(true)
    try {
      const updated = await updateSchedule(newHours)
      setSchedule(updated)
      setMessage(`Scheduler updated to every ${newHours} hour(s)`)
    } catch {
      setMessage('Failed to update schedule')
    } finally {
      setSchedLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      <h1 className="text-2xl font-bold text-white">Admin</h1>

      {/* Generate */}
      <div className="bg-gray-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-3">Generate New Game</h2>
        <p className="text-sm text-gray-400 mb-4">
          Triggers the 3-step AI pipeline: Product → Builder → Evaluator
        </p>
        <button
          onClick={handleTrigger}
          disabled={triggering || (job?.status === 'running' || job?.status === 'pending')}
          className="bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-5 py-2 rounded-lg transition-colors"
        >
          {triggering ? 'Starting…' : '🚀 Generate Game'}
        </button>

        {message && (
          <p className="mt-3 text-sm text-yellow-400">{message}</p>
        )}

        {job && (
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-300">Job: <code className="text-brand-400">{job.job_id.slice(0, 8)}…</code></h3>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                job.status === 'completed' ? 'bg-green-900 text-green-300' :
                job.status === 'failed' ? 'bg-red-900 text-red-300' :
                job.status === 'running' ? 'bg-brand-900 text-brand-300' :
                'bg-gray-700 text-gray-300'
              }`}>{job.status}</span>
            </div>

            <StepTimeline job={job} />

            {job.status === 'completed' && job.game_id && (
              <div className="bg-green-900/20 border border-green-700 rounded-lg p-3 text-sm text-green-300">
                ✅ Game created!{' '}
                <a href={`/games/${job.game_id}`} className="underline">View game</a>
                {' · '}
                <a href={`/games/${job.game_id}/play`} className="underline">Play now</a>
              </div>
            )}

            {job.status === 'failed' && (
              <div className="bg-red-900/20 border border-red-700 rounded-lg p-3 text-sm text-red-300">
                ❌ Pipeline failed: {job.error}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Logs */}
      <LogViewer />

      {/* Scheduler */}
      <div className="bg-gray-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-3">Scheduler</h2>

        {schedule && (
          <div className="text-sm text-gray-400 mb-4 space-y-1">
            <p>Status: <span className={schedule.running ? 'text-green-400' : 'text-red-400'}>{schedule.running ? 'Running' : 'Stopped'}</span></p>
            <p>Interval: <span className="text-white">{schedule.interval_hours} hour(s)</span></p>
            {schedule.next_run_time && (
              <p>Next run: <span className="text-white">{new Date(schedule.next_run_time).toLocaleString()}</span></p>
            )}
          </div>
        )}

        <div className="flex items-end gap-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Interval (hours)</label>
            <input
              type="number"
              min={1}
              value={newHours}
              onChange={e => setNewHours(Number(e.target.value))}
              className="w-24 bg-gray-700 border border-gray-600 text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-brand-500"
            />
          </div>
          <button
            onClick={handleScheduleUpdate}
            disabled={schedLoading}
            className="bg-gray-700 hover:bg-gray-600 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {schedLoading ? 'Saving…' : 'Update'}
          </button>
        </div>
      </div>
    </div>
  )
}
