import { MotionConfig } from 'motion/react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminPage from './pages/AdminPage'
import HomePage from './pages/HomePage'
import PortalPage from './pages/PortalPage'
import SrishtiDirectPage from './pages/SrishtiDirectPage'

const butter = [0.22, 1, 0.36, 1]

export default function App() {
  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'tween', duration: 0.66, ease: butter }}>
    <BrowserRouter>
      <Routes>
        {/* Srishti’s gift. She never hits the name gate. */}
        <Route path="/" element={<SrishtiDirectPage />} />
        <Route path="/for-you" element={<Navigate to="/" replace />} />
        {/* Contributors enter by name */}
        <Route path="/write" element={<HomePage />} />
        <Route path="/p/:token" element={<PortalPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </MotionConfig>
  )
}
