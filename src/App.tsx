import { HashRouter, Route, Routes } from 'react-router-dom'
import { Worlds } from './pages/Worlds'
import { WorldLayout } from './pages/WorldLayout'
import { WorldHome } from './pages/WorldHome'
import { Explore } from './pages/Explore'
import { EntryPage } from './pages/EntryPage'
import { Timeline } from './pages/Timeline'
import { Graph } from './pages/Graph'
import { FamilyTree } from './pages/FamilyTree'
import { Sessions } from './pages/Sessions'
import { WorldSettings } from './pages/WorldSettings'

// HashRouter: funciona igual en la web estática y dentro de Tauri
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Worlds />} />
        <Route path="/w/:worldId" element={<WorldLayout />}>
          <Route index element={<WorldHome />} />
          <Route path="explore" element={<Explore />} />
          <Route path="e/:entryId" element={<EntryPage />} />
          <Route path="timeline" element={<Timeline />} />
          <Route path="graph" element={<Graph />} />
          <Route path="family/:entryId?" element={<FamilyTree />} />
          <Route path="sessions" element={<Sessions />} />
          <Route path="settings" element={<WorldSettings />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
