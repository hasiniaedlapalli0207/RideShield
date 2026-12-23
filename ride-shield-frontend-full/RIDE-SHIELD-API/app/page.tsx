'use client'
import { useRouter } from "next/navigation";
import { useState, useEffect } from 'react'
import { api } from '@/lib/api'
import {
  ArrowRight,
  Bike,
  CalendarDays,
  CarFront,
  Check,
  ChevronRight,
  CircleCheck,
  LockKeyhole,
  Menu,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UsersRound,
  X,
  Zap,
} from 'lucide-react'

const categories = [
  { label: 'Cars', count: '124 vehicles', icon: CarFront },
  { label: 'Bikes', count: '86 vehicles', icon: Bike },
  { label: 'Scooters', count: '52 vehicles', icon: Zap },
  { label: 'Luxury', count: '28 vehicles', icon: Sparkles },
]

export default function Page() {
  const [auth, setAuth] = useState<'login' | 'register' | 'otp' | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searched, setSearched] = useState(false)

  // Live database vehicles state
  const [vehicles, setVehicles] = useState<any[]>([])
  const [loadingVehicles, setLoadingVehicles] = useState(true)
  const [vehicleError, setVehicleError] = useState('')

  // Fetch live vehicles from MongoDB on load
  useEffect(() => {
    async function loadVehicles() {
      try {
        setLoadingVehicles(true)
        const data = await api.getVehicles() as any[]
        setVehicles(Array.isArray(data) ? data : [])
      } catch (err) {
        setVehicleError('Could not load vehicles from database.')
      } finally {
        setLoadingVehicles(false)
      }
    }
    loadVehicles()
  }, [])

  return (
    <main className="site-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Ride Shield home">
          <span className="brand-mark"><ShieldCheck size={21} strokeWidth={2.2} /></span>
          <span>ride<span>shield</span></span>
        </a>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
          <a className="active" href="#top">Home</a>
          <a href="#vehicles">Explore vehicles</a>
          <a href="#how-it-works">How it works</a>
          <a href="#why-us">About us</a>
        </nav>
        <div className="header-actions">
          <button className="link-button" onClick={() => setAuth('login')}>Log in</button>
          <button className="button button-dark button-small" onClick={() => setAuth('register')}>Get started <ArrowRight size={15} /></button>
        </div>
        <button className="menu-button" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}><Menu size={22} /></button>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> Move with confidence</div>
          <h1>Your journey.<br /><em>Your choice.</em><br />Your ride.</h1>
          <p>Premium vehicles, thoughtfully verified. Find the perfect way to move through your city — with the confidence that every detail is taken care of.</p>
          <div className="hero-proof"><div className="avatar-stack"><span>AS</span><span>RK</span><span>NM</span></div><span><strong>10,000+</strong> journeys made safer</span></div>
        </div>
        <div className="hero-visual">
          <img src="/images/ride-shield-hero.png" alt="Luxury SUV driving along a coastal road" />
          <div className="hero-badge"><CircleCheck size={17} /><span><strong>Verified</strong><small>Every ride, every time</small></span></div>
          <div className="hero-location"><MapPin size={16} /><span>Goa, India</span></div>
        </div>
      </section>

      <section className="search-card" aria-label="Search for vehicles">
        <div className="search-field"><MapPin size={18} /><label>Pick-up location<select defaultValue="Goa, India"><option>Goa, India</option><option>Mumbai, India</option><option>Bengaluru, India</option></select></label></div>
        <div className="search-divider" />
        <div className="search-field"><CalendarDays size={18} /><label>Pick-up date<input type="text" defaultValue="12 Aug, 2024" /></label></div>
        <div className="search-divider" />
        <div className="search-field"><CalendarDays size={18} /><label>Return date<input type="text" defaultValue="15 Aug, 2024" /></label></div>
        <button className="button button-teal search-button" onClick={() => setSearched(true)}><Search size={17} /> Search vehicles</button>
        {searched && <div className="search-note"><Check size={14} /> Showing available rides near you</div>}
      </section>

      <section className="section categories-section">
        <div className="section-heading"><div><span className="kicker">Find your fit</span><h2>Choose your way to move.</h2></div><a href="#vehicles" className="text-link">View all vehicles <ArrowRight size={16} /></a></div>
        <div className="category-grid">{categories.map(({ label, count, icon: Icon }) => <a href="#vehicles" className="category-card" key={label}><span className="category-icon"><Icon size={23} /></span><span><strong>{label}</strong><small>{count}</small></span><ChevronRight size={18} className="category-arrow" /></a>)}</div>
      </section>

      <section className="section vehicles-section" id="vehicles">
        <div className="section-heading">
          <div><span className="kicker">Curated for you</span><h2>Popular near you.</h2></div>
          <div className="slider-actions"><button aria-label="Previous vehicles">←</button><button aria-label="Next vehicles">→</button></div>
        </div>

        {loadingVehicles ? (
          <div className="py-12 text-center text-slate-500">Loading verified vehicles from database...</div>
        ) : vehicleError ? (
          <div className="p-6 bg-red-50 text-red-600 rounded-xl text-center">
            <p>{vehicleError}</p>
            <button className="mt-2 text-xs underline font-semibold" onClick={() => window.location.reload()}>Retry</button>
          </div>
        ) : vehicles.length === 0 ? (
          <div className="p-12 bg-slate-50 rounded-2xl text-center text-slate-600">
            <p className="font-medium">No vehicles added to the database yet.</p>
            <p className="text-xs text-slate-400 mt-1">Add vehicles via your owner dashboard or MongoDB collection.</p>
          </div>
        ) : (
          <div className="vehicle-grid">
            {vehicles.map((vehicle) => (
              <article className="vehicle-card" key={vehicle._id || vehicle.name}>
                <div className="vehicle-image">
                  <img src={vehicle.image || '/images/ride-shield-sedan.png'} alt={vehicle.name} />
                  <button className="heart-button" aria-label={`Save ${vehicle.name}`}>♡</button>
                  <span className="verified-pill"><ShieldCheck size={12} /> {vehicle.status || 'Verified'}</span>
                </div>
                <div className="vehicle-info">
                  <div className="vehicle-title">
                    <div>
                      <h3>{vehicle.name}</h3>
                      <span>{vehicle.type}</span>
                    </div>
                    <div className="rating"><Star size={13} fill="currentColor" /> {vehicle.rating || '4.8'}</div>
                  </div>
                  <div className="vehicle-meta">
                    <span>{vehicle.specs || '5 seats · Automatic'}</span>
                    <strong>₹{vehicle.price}<small>/ day</small></strong>
                  </div>
                  <button className="button button-outline book-button" onClick={() => setAuth('login')}>
                    Book Now <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="why-section" id="why-us"><div className="section why-inner"><div className="why-copy"><span className="kicker kicker-light">The Ride Shield standard</span><h2>More than a vehicle.<br /><em>Peace of mind.</em></h2><p>We believe getting there should feel as good as arriving. That&apos;s why every vehicle and owner on our platform passes a thorough verification process.</p><a className="button button-ivory" href="#how-it-works">Why Ride Shield <ArrowRight size={16} /></a></div><div className="benefit-list"><div className="benefit"><span><ShieldCheck size={21} /></span><div><h3>Verified at every turn</h3><p>Vehicles and owners you can trust, checked by our team.</p></div></div><div className="benefit"><span><LockKeyhole size={21} /></span><div><h3>Simple, transparent pricing</h3><p>No surprises. See exactly what you&apos;re paying before you book.</p></div></div><div className="benefit"><span><UsersRound size={21} /></span><div><h3>People-first support</h3><p>Real help from real people, whenever you need it.</p></div></div></div></div></section>

      <section className="section steps-section" id="how-it-works"><div className="section-heading centered"><div><span className="kicker">A better way to go</span><h2>Ready when you are.</h2></div><p>From your first search to your final stop, we keep things clear, secure, and completely yours.</p></div><div className="steps"><div className="step"><span>01</span><MapPin size={22} /><h3>Choose your ride</h3><p>Browse verified vehicles from trusted local owners.</p></div><div className="step"><span>02</span><CalendarDays size={22} /><h3>Book with ease</h3><p>Pick your dates, review the details, and confirm.</p></div><div className="step"><span>03</span><ShieldCheck size={22} /><h3>Enjoy the journey</h3><p>Collect the keys and move with total confidence.</p></div></div></section>

      <footer className="footer"><div className="footer-top"><div><a className="brand brand-light" href="#top"><span className="brand-mark"><ShieldCheck size={21} /></span><span>ride<span>shield</span></span></a><p>Move through life with confidence.</p></div><div className="footer-links"><div><strong>Explore</strong><a href="#vehicles">All vehicles</a><a href="#how-it-works">How it works</a><a href="#why-us">About us</a></div><div><strong>Company</strong><a href="#top">For owners</a><a href="#top">Help center</a><a href="#top">Contact</a></div><div><strong>Follow along</strong><a href="#top">◎ Instagram</a><a href="#top">LinkedIn</a></div></div></div><div className="footer-bottom"><span>© 2026 Ride Shield. All rights reserved.</span><span>Privacy policy &nbsp; · &nbsp; Terms of use</span></div></footer>

      {auth && <AuthModal mode={auth} onClose={() => setAuth(null)} onChange={setAuth} />}
    </main>
  )
}


function AuthModal({
  mode,
  onClose,
  onChange,
}: {
  mode: 'login' | 'register' | 'otp'
  onClose: () => void
  onChange: (mode: 'login' | 'register' | 'otp') => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const router = useRouter();

  async function handleSubmit() {
    setLoading(true)
    setMessage('')
    setError('')

    try {
      if (mode === 'register') {
        const result = await api.register({
          name,
          email,
          password,
          role,
        }) as { message?: string; email?: string }

        setEmail(result.email || email)
        setMessage(result.message || 'Check your email for the verification code.')
        onChange('otp')
      } else if (mode === 'login') {
        const result = await api.login({
          email,
          password,
          role,
        }) as {
          message?: string
          user?: { id: string; name: string; email: string; role: string }
        }

        if (result.user) {
          localStorage.setItem('rideShieldUser', JSON.stringify(result.user))
          onClose()

          // Route user based on their account role after successful login
          if (result.user.role === 'owner') {
            router.push('/owner/dashboard')
          } else if (result.user.role === 'admin') {
            router.push('/admin/dashboard')
          } else {
            router.push('/dashboard')
          }
        }

        setMessage(result.message || 'Login successful.')
      } else {
        const result = await api.verifyOtp({ email, otp }) as { message?: string }
        setMessage(result.message || 'Email verified. You can now log in.')
        onChange('login')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  async function handleResendOtp() {
    setLoading(true)
    setMessage('')
    setError('')

    try {
      const result = await api.resendOtp({ email }) as { message?: string }
      setMessage(result.message || 'A new code has been sent.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend the code.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <span className="kicker">Welcome to Ride Shield</span>

        <h2 id="auth-title">
          {mode === 'login'
            ? 'Good to see you.'
            : mode === 'register'
              ? 'Start your journey.'
              : 'Verify your email.'}
        </h2>

        <p className="auth-intro">
          {mode === 'login'
            ? 'Log in to continue to your next adventure.'
            : mode === 'register'
              ? 'Create an account and move with confidence.'
              : `Enter the 6-digit code sent to ${email}.`}
        </p>

        {mode === 'register' && (
          <>
            <label className="auth-label">
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
              />
            </label>

            <label className="auth-label">
              Account type
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="student">Renter</option>
                <option value="owner">Vehicle owner</option>
              </select>
            </label>
          </>
        )}

        {mode !== 'otp' ? (
          <>
            <label className="auth-label">
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>

            <label className="auth-label">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
              />
            </label>
          </>
        ) : (
          <label className="auth-label">
            6-digit email verification code
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter OTP"
              inputMode="numeric"
              maxLength={6}
              required
            />
          </label>
        )}

        {error && <p role="alert" className="auth-error">{error}</p>}
        {message && <p role="status" className="auth-message">{message}</p>}

        <button
          className="button button-teal full-button"
          disabled={loading}
          onClick={handleSubmit}
        >
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Log in'
              : mode === 'register'
                ? 'Create account'
                : 'Verify email'}
          {!loading && <ArrowRight size={16} />}
        </button>

        {mode === 'otp' && (
          <button
            className="text-button"
            disabled={loading}
            onClick={handleResendOtp}
          >
            Resend verification code
          </button>
        )}

        {mode !== 'otp' && (
          <p className="switch-auth">
            {mode === 'login' ? 'New to Ride Shield?' : 'Already have an account?'}{' '}
            <button onClick={() => onChange(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Create an account' : 'Log in'}
            </button>
          </p>
        )}
      </div>
    </div>
  )
}