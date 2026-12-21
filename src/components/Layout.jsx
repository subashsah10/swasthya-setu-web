import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart3, Compass, HeartHandshake, HeartPulse, LayoutGrid, LogOut,
  Menu, Moon, Sun, Users, ClipboardCheck, X, Search,
} from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import { useDemo } from '../context/DemoContext.js'
import { DemoChip } from '../ui/DemoChip.jsx'
import { strings } from '../strings.js'
import { Sheet } from '../ui/Sheet.jsx'
import CommandPalette from '../ui/CommandPalette.jsx'
import { useToast } from '../ui/useToast.js'
import { useFocusTrap } from '../hooks/useFocusTrap.js'

function LoginModal({ onClose }) {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const dialogRef = useRef(null)
  useFocusTrap(dialogRef, true)

  useEffect(() => {
    function closeOnEscape(event) { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try { await login({ email, password }); onClose() }
    catch (loginError) { setError(loginError.message || 'Unable to sign in. Please check your credentials and try again.') }
    finally { setIsSubmitting(false) }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="login-title" ref={dialogRef} tabIndex={-1}>
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close sign in"><X size={20} /></button>
        <span className="eyebrow">Secure access</span>
        <h2 id="login-title">Sign in to SwasthyaSetu</h2>
        <p className="muted-copy">For registered NGO partners and administrators.</p>
        <form className="stack-form" onSubmit={handleSubmit}>
          <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary full-width" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </section>
    </div>
  )
}

function ThemeToggle({ theme, onToggle }) {
  return <button type="button" className="icon-button" onClick={onToggle} aria-label={theme === 'dark' ? strings.theme.light : strings.theme.dark}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
}

export default function Layout() {
  const { user, logout, loginModalOpen, openLoginModal, closeLoginModal } = useAuth()
  const [moreOpen, setMoreOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('swasthya-theme') || 'light')
  const location = useLocation()
  const { includeDemo, setIncludeDemo } = useDemo()
  const showToast = useToast()
  const isSurveyPage = location.pathname === '/survey'
  const canControlDemo = (user?.role === 'NGO' || user?.role === 'ADMIN') && !isSurveyPage
  const showDemoNotice = includeDemo && !isSurveyPage

  useEffect(() => {
    const saved = localStorage.getItem('swasthya-theme')
    if (saved) document.documentElement.dataset.theme = saved
  }, [])

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      localStorage.setItem('swasthya-theme', next)
      return next
    })
  }, [])
  useEffect(() => {
    function openPalette(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
      }
    }
    window.addEventListener('keydown', openPalette)
    return () => window.removeEventListener('keydown', openPalette)
  }, [])

  const primary = [
    ['Explore', '/map', Compass],
    ['Plan', '/camps', LayoutGrid],
    ['Impact', '/impact', HeartHandshake],
    ['Compare', '/compare', BarChart3],
  ]
  const desktopPrimary = [
    ...primary,
    ['Resources', '/resources', HeartPulse],
    ['Survey', '/survey', ClipboardCheck],
  ]
  if (user?.role === 'NGO' || user?.role === 'ADMIN') desktopPrimary.push(['Operations', '/dashboard', BarChart3])
  if (user?.role === 'ADMIN') desktopPrimary.push(['Admin', '/admin', Users])

  const mobileMore = [
    ['Compare', '/compare', BarChart3],
    ['Resources', '/resources', HeartPulse],
    ['Operations', '/dashboard', BarChart3],
    ['Admin', '/admin', Users],
  ].filter(([label]) => label !== 'Operations' || user?.role === 'NGO' || user?.role === 'ADMIN')
    .filter(([label]) => label !== 'Admin' || user?.role === 'ADMIN')

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="desktop-rail" aria-label="Primary navigation">
        <Link className="rail-brand" to="/" aria-label="SwasthyaSetu home"><HeartPulse size={24} /><span>SwasthyaSetu</span></Link>
        <nav className="rail-nav">
          {desktopPrimary.map(([label, path, Icon]) => (
            <NavLink key={path} to={path} end={path === '/'} aria-label={label}>
              <Icon size={20} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="rail-account">
          {user ? <button type="button" className="rail-account-button" onClick={logout}><LogOut size={18} /><span>Logout</span></button>
            : <button type="button" className="rail-account-button" onClick={openLoginModal}><Users size={18} /><span>Login</span></button>}
        </div>
      </aside>
      <div className="app-workspace">
        <header className="top-bar" aria-label="Application header">
          <Link className="mobile-brand" to="/" aria-label="SwasthyaSetu home"><HeartPulse size={22} /><strong>SwasthyaSetu</strong></Link>
          <button type="button" className="icon-button command-search" aria-label={strings.palette.open} title={strings.palette.shortcut} onClick={() => setPaletteOpen(true)}><Search size={19} /></button>
          <div className="top-bar-actions">
            {canControlDemo && <label className="demo-switch"><input type="checkbox" checked={includeDemo} onChange={(event) => setIncludeDemo(event.target.checked)} /><span>{strings.includeDemoData}</span></label>}
            {includeDemo && <DemoChip />}
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button type="button" className="top-login" onClick={user ? logout : openLoginModal}>{user ? 'Logout' : strings.signIn}</button>
          </div>
        </header>
        {showDemoNotice && <div className="demo-data-notice" role="note">{strings.demoDataNotice}</div>}
        <main id="main-content" className={`workspace-main${location.pathname === '/' ? ' home-main' : ''}${showDemoNotice ? ' has-demo-notice' : ''}`}><Outlet /></main>
      </div>
      <nav className="mobile-tabs" aria-label="Mobile navigation">
        <NavLink to="/map"><Compass size={20} /><span>Explore</span></NavLink>
        <NavLink to="/survey"><ClipboardCheck size={20} /><span>Survey</span></NavLink>
        <NavLink to="/camps"><LayoutGrid size={20} /><span>Plan</span></NavLink>
        <NavLink to="/impact"><HeartHandshake size={20} /><span>Impact</span></NavLink>
        <button type="button" onClick={() => setMoreOpen(true)}><Menu size={20} /><span>More</span></button>
      </nav>
      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title={strings.nav.more}>
        <nav className="more-nav" aria-label="More navigation">
          {mobileMore.map(([label, path, Icon]) => <NavLink key={path} to={path} onClick={() => setMoreOpen(false)}><Icon size={20} /><span>{label}</span></NavLink>)}
          {!user && <button type="button" className="button button-primary" onClick={() => { setMoreOpen(false); openLoginModal() }}>{strings.signIn}</button>}
        </nav>
      </Sheet>
      {loginModalOpen && <LoginModal onClose={closeLoginModal} />}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} user={user} theme={theme} onToggleTheme={toggleTheme} onToast={showToast} />
    </div>
  )
}
