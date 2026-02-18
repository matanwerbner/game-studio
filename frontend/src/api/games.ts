import client from './client'

export interface GameSummary {
  game_id: string
  title: string
  description: string
  genre: string
  theme: string
  created_at: string
  overall_score: number | null
  likes_count: number
}

export interface EvaluationDetail {
  fun_score: number
  code_quality: number
  originality: number
  adherence_to_spec: number
  playability: number
  overall_score: number
  review: string
  evaluated_at: string
}

export interface GameDetail extends GameSummary {
  status: string
  spec: Record<string, unknown> | null
  evaluation: EvaluationDetail | null
}

export interface GamesListResponse {
  total: number
  page: number
  page_size: number
  pages: number
  games: GameSummary[]
}

export interface LikeResponse {
  likes_count: number
  liked: boolean
}

export async function listGames(params: {
  genre?: string
  theme?: string
  sort?: 'likes' | 'rating' | 'created_at'
  page?: number
  page_size?: number
}): Promise<GamesListResponse> {
  const res = await client.get('/games', { params })
  return res.data
}

export async function getGame(id: string): Promise<GameDetail> {
  const res = await client.get(`/games/${id}`)
  return res.data
}

export async function likeGame(id: string): Promise<LikeResponse> {
  const res = await client.post(`/games/${id}/like`)
  return res.data
}

export async function listGenres(): Promise<string[]> {
  const res = await client.get('/games/genres')
  return res.data
}

export async function listThemes(): Promise<string[]> {
  const res = await client.get('/games/themes')
  return res.data
}
