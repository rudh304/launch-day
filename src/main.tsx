import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Home } from './pages/Home'
import { ChapterPage } from './pages/ChapterPage'
import { MapPage } from './pages/MapPage'
import { RouteFocus } from './components/RouteFocus'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <RouteFocus />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/ch/:ch" element={<ChapterPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
