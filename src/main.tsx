import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Home } from './pages/Home'
import { StoryHome } from './pages/StoryHome'
import { MissionPage } from './pages/MissionPage'
import { LaunchPage } from './pages/LaunchPage'
import { ChapterQuiz } from './pages/room/ChapterQuiz'
import { LabPage, LabsList } from './pages/room/LabsPages'
import { ChapterPage } from './pages/ChapterPage'
import { MapPage } from './pages/MapPage'
import { RoomHub } from './pages/room/RoomHub'
import { MixedQuiz } from './pages/room/MixedQuiz'
import { Traps } from './pages/room/Traps'
import { CasePlay, CasesList } from './pages/room/Cases'
import { IssueLog } from './pages/room/IssueLog'
import { Opa } from './pages/room/Opa'
import { Formulas } from './pages/room/Formulas'
import { Night } from './pages/room/Night'
import { SectionQuiz } from './pages/room/SectionQuiz'
import { RouteFocus } from './components/RouteFocus'
import { SiteFooter } from './components/SiteFooter'
import './styles.css'
import './room.css'
import './story.css'
import './labs.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <RouteFocus />
      <Routes>
        <Route path="/" element={<StoryHome />} />
        <Route path="/file" element={<Home />} />
        <Route path="/mission/:n" element={<MissionPage />} />
        <Route path="/mission/:n/:step" element={<MissionPage />} />
        <Route path="/launch" element={<LaunchPage />} />
        <Route path="/room/chapter/:ch" element={<ChapterQuiz />} />
        <Route path="/room/labs" element={<LabsList />} />
        <Route path="/room/labs/:id" element={<LabPage />} />
        <Route path="/ch/:ch" element={<ChapterPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/room" element={<RoomHub />} />
        <Route path="/room/mixed" element={<MixedQuiz />} />
        <Route path="/room/traps" element={<Traps />} />
        <Route path="/room/cases" element={<CasesList />} />
        <Route path="/room/cases/:id" element={<CasePlay />} />
        <Route path="/room/issues" element={<IssueLog />} />
        <Route path="/room/opa" element={<Opa />} />
        <Route path="/room/formulas" element={<Formulas />} />
        <Route path="/room/night" element={<Night />} />
        <Route path="/room/section/:ch/:sec" element={<SectionQuiz />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <SiteFooter />
    </BrowserRouter>
  </StrictMode>,
)
