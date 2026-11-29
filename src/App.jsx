import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminPage from './pages/AdminPage'
import HomePage from './pages/HomePage'
import PortalPage from './pages/PortalPage'
import SrishtiDirectPage from './pages/SrishtiDirectPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Contributors enter by name */}
        <Route path="/" element={<HomePage />} />
        {/* Srishti’s private gift — no name typing */}
        <Route path="/for-you" element={<SrishtiDirectPage />} />
        <Route path="/p/:token" element={<PortalPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
