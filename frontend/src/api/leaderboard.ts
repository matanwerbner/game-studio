import client from './client'
import type { GameSummary } from './games'

export interface LeaderboardResponse {
  by_likes: GameSummary[]
  by_rating: GameSummary[]
}

export async function getLeaderboard(): Promise<LeaderboardResponse> {
  const res = await client.get('/leaderboard')
  return res.data
}
