import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { HeartPulse, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/useAuth.js'

const links = [
  ['Home', '/'],
  ['Gap Map', '/map'],
  ['Dashboard', '/dashboard'],
  ['Compare', '/compare'],
  ['Resources', '/resources'],
  ['Camps', '/camps'],
  ['Submit Survey', '/survey'],
]

function LoginModal({ onClose }) {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      await login({ email, password })
      onClose()
    } catch (loginError) {
      setError(loginError.message || 'Unable to sign in. Please check your credentials and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close sign in">
          <X size={20} />
        </button>
        <span className="eyebrow">Secure access</span>
        <h2 id="login-title">Sign in to SwasthyaSetu</h2>
        <p className="muted-copy">For registered NGO partners and administrators.</p>
        <form className="stack-form" onSubmit={handleSubmit}>
          <label>
            Email address
            <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Password
            <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary full-width" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default function Layout() {
  const { user, logout, loginModalOpen, openLoginModal, closeLoginModal } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="site-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="nav-container">
          <Link className="brand" to="/" aria-label="SwasthyaSetu home">
            <span className="brand-mark"><HeartPulse size={22} strokeWidth={2.2} /></span>
            <span className="brand-name">Swasthya<span>Setu</span></span>
          </Link>
          <button className="icon-button mobile-menu-toggle" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
            {links.map(([label, path]) => (
              <NavLink key={path} to={path} end={path === '/'} onClick={() => setMenuOpen(false)}>{label}</NavLink>
            ))}
            {user?.role === 'ADMIN' && <NavLink to="/admin" onClick={() => setMenuOpen(false)}>Admin</NavLink>}
            {user ? (
              <div className="account-nav">
                <span className="user-pill" title={user.email}>
                  <span className="user-avatar">{(user.organizationName || 'S').slice(0, 1).toUpperCase()}</span>
                  <span className="user-details"><strong>{user.organizationName}</strong><small className="role-badge">{user.role}</small></span>
                </span>
                <button className="button button-outline logout-button" type="button" onClick={logout}><LogOut size={15} /> Logout</button>
              </div>
            ) : (
              <button className="button button-primary nav-login" type="button" onClick={() => { openLoginModal(); setMenuOpen(false) }}>NGO / Admin Login</button>
            )}
          </nav>
        </div>
      </header>
      <main id="main-content"><Outlet /></main>
      <footer className="site-footer">
        <div className="footer-inner">
          <Link className="brand footer-brand" to="/">
            <span className="brand-mark"><HeartPulse size={20} /></span>
            <span className="brand-name">Swasthya<span>Setu</span></span>
          </Link>
          <p>SwasthyaSetu is a community healthcare planning tool. It does not provide medical diagnosis, treatment, or emergency services.</p>
          <span className="footer-location">Built for stronger, healthier communities</span>
        </div>
      </footer>
      {loginModalOpen && <LoginModal onClose={closeLoginModal} />}
    </div>
  )
}
