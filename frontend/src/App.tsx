import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import BrowsePage from './pages/BrowsePage'
import GameDetailPage from './pages/GameDetailPage'
import GamePlayerPage from './pages/GamePlayerPage'
import LeaderboardPage from './pages/LeaderboardPage'
import AdminPage from './pages/AdminPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Full-screen player — no navbar */}
        <Route path="/games/:id/play" element={<GamePlayerPage />} />

        {/* All other routes get the navbar layout */}
        <Route
          path="*"
          element={
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<BrowsePage />} />
                  <Route path="/games/:id" element={<GameDetailPage />} />
                  <Route path="/leaderboard" element={<LeaderboardPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                </Routes>
              </main>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
