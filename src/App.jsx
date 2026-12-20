import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { ErrorBoundary } from './ui/ErrorBoundary.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const CampsPage = lazy(() => import('./pages/CampsPage.jsx'))
const ComparePage = lazy(() => import('./pages/ComparePage.jsx'))
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const HomePage = lazy(() => import('./pages/HomePage.jsx'))
const MapPage = lazy(() => import('./features/explore/ExplorePage.jsx'))
const MapPageClassic = lazy(() => import('./pages/MapPageClassic.jsx'))
const ResourcesPage = lazy(() => import('./pages/ResourcesPage.jsx'))
const SurveyPage = lazy(() => import('./pages/SurveyPage.jsx'))
const ImpactPage = lazy(() => import('./pages/ImpactPage.jsx'))
const UiKitPage = lazy(() => import('./pages/UiKitPage.jsx'))

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="page-shell page-section"><div className="loading-panel" role="status">Loading page…</div></div>}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="map" element={<MapPage />} />
            <Route path="map-classic" element={<MapPageClassic />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="compare" element={<ComparePage />} />
            <Route path="resources" element={<ResourcesPage />} />
            <Route path="camps" element={<CampsPage />} />
            <Route path="survey" element={<SurveyPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="impact" element={<ImpactPage />} />
            {import.meta.env.DEV && <Route path="ui-kit" element={<UiKitPage />} />}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
