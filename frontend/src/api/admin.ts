import client from './client'

export interface JobStatus {
  job_id: string
  status: string
  created_at: string
  updated_at: string
  game_id: string | null
  steps: string[]
  error: string | null
}

export interface ScheduleStatus {
  interval_hours: number
  next_run_time: string | null
  running: boolean
}

export async function triggerGenerate(): Promise<{ job_id: string }> {
  const res = await client.post('/admin/generate')
  return res.data
}

export async function getJob(jobId: string): Promise<JobStatus> {
  const res = await client.get(`/admin/jobs/${jobId}`)
  return res.data
}

export async function getSchedule(): Promise<ScheduleStatus> {
  const res = await client.get('/admin/schedule')
  return res.data
}

export async function updateSchedule(hours: number): Promise<ScheduleStatus> {
  const res = await client.post('/admin/schedule', { hours })
  return res.data
}

export async function getLogs(n = 100): Promise<string[]> {
  const res = await client.get('/admin/logs', { params: { n } })
  return res.data
}
