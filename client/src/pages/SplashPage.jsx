import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import assets from '../assets/assets'

const SplashPage = () => {
  const [phase, setPhase] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 400)
    const t2 = setTimeout(() => setPhase(2), 1000)
    const t3 = setTimeout(() => setPhase(3), 1700)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [])

  const go = () => {
    sessionStorage.setItem('mitrax_splash', 'true')
    navigate('/login')
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgb(var(--brand-primary)/0.12)] blur-[100px]" />
        <div className="absolute right-0 bottom-0 h-64 w-64 rounded-full bg-[rgb(var(--brand-accent)/0.10)] blur-[80px]" />
      </div>

      <div className="relative flex flex-col items-center">
        {/* Logo */}
        <div
          className="transition-all duration-700"
          style={{ opacity: phase >= 1 ? 1 : 0, transform: phase >= 1 ? 'scale(1) translateY(0)' : 'scale(0.7) translateY(20px)' }}
        >
          <div className="relative mx-auto flex h-28 w-28 items-center justify-center rounded-[32px] shadow-[0_20px_60px_rgb(var(--brand-primary)/0.30)]"
            style={{ background: 'linear-gradient(135deg, rgb(var(--brand-primary)), rgb(var(--brand-primary-hover)))' }}
          >
            <img src={assets.logo_icon} alt="" className="h-16 w-16 brightness-0 invert" />
            {/* Shine */}
            <div className="absolute inset-0 rounded-[32px] bg-gradient-to-br from-white/20 to-transparent" />
          </div>
        </div>

        {/* Title */}
        <div
          className="mt-8 transition-all duration-700"
          style={{ opacity: phase >= 2 ? 1 : 0, transform: phase >= 2 ? 'translateY(0)' : 'translateY(16px)' }}
        >
          <h1 className="heading-font text-5xl font-bold tracking-tight text-[rgb(var(--text-primary))] sm:text-6xl">
            MitraX
          </h1>
          <p className="mt-3 max-w-xs text-base leading-7 text-[rgb(var(--text-secondary))] sm:text-lg">
            Realtime chat, calls & social — all in one place.
          </p>
          {/* Feature pills */}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {['💬 Messaging', '📞 Calls', '👥 Social', '🔔 Notifications'].map((f) => (
              <span key={f} className="rounded-full border border-[rgb(var(--border-subtle)/0.14)] bg-[rgb(var(--surface-2)/0.6)] px-3 py-1 text-xs text-[rgb(var(--text-secondary))]">
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div
          className="mt-12 flex w-full max-w-xs flex-col gap-3 transition-all duration-700"
          style={{ opacity: phase >= 3 ? 1 : 0, transform: phase >= 3 ? 'translateY(0)' : 'translateY(24px)', pointerEvents: phase >= 3 ? 'auto' : 'none' }}
        >
          <button onClick={go} className="ui-button-primary w-full !rounded-[18px] !py-4 !text-base">
            Get Started
          </button>
          <button onClick={go} className="ui-button-secondary w-full !rounded-[18px] !py-4 !text-base">
            I already have an account
          </button>
          <p className="text-xs text-[rgb(var(--text-muted))]">
            By continuing you agree to our Terms & Privacy Policy
          </p>
        </div>
      </div>
    </div>
  )
}

export default SplashPage
