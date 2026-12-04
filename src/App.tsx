import { HashRouter, Route, Routes } from 'react-router-dom'
import { Worlds } from './pages/Worlds'
import { WorldLayout } from './pages/WorldLayout'
import { WorldHome } from './pages/WorldHome'
import { Explore } from './pages/Explore'
import { EntryPage } from './pages/EntryPage'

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
        </Route>
      </Routes>
    </HashRouter>
  )
}
