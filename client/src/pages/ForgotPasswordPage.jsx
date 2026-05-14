import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { normalizeEnvValue } from '../lib/utils'
import toast from 'react-hot-toast'
import ThemeToggle from '../components/ThemeToggle'

const backendUrl = normalizeEnvValue(import.meta.env.VITE_BACKEND_URL) || ''

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('')
  const [step, setStep] = useState('email') 
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSendOtp = async (e) => {
    e.preventDefault()
    if (!email) return toast.error('Enter your email')
    setLoading(true)
    try {
      const { data } = await axios.post(`${backendUrl}/api/auth/forgot-password`, { email })
      if (data.success) {
        toast.success('OTP sent to your email')
        setStep('otp')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    if (!otp) return toast.error('Enter the OTP')
    setLoading(true)
    try {
      const { data } = await axios.post(`${backendUrl}/api/auth/verify-otp`, { email, otp })
      if (data.success) {
        toast.success('OTP verified')
        setStep('reset')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (newPassword.length < 8) return toast.error('Password must be at least 8 characters')
    setLoading(true)
    try {
      const { data } = await axios.post(`${backendUrl}/api/auth/reset-password`, { email, otp, newPassword })
      if (data.success) {
        toast.success('Password reset successfully')
        navigate('/login')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen px-4 py-6 md:px-6 lg:px-10">
      <div className="mx-auto flex w-full max-w-md justify-end pb-4">
        <ThemeToggle />
      </div>

      <div className="surface-panel-strong mx-auto max-w-md rounded-[28px] p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={() => step === 'email' ? navigate('/login') : setStep('email')}
            className="ui-button-secondary !min-h-10 !rounded-full !px-3"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h2 className="heading-font text-xl font-semibold text-[rgb(var(--text-primary))]">
              {step === 'email' ? 'Reset Password' : step === 'otp' ? 'Verify OTP' : 'New Password'}
            </h2>
            <p className="text-sm text-[rgb(var(--text-secondary))]">
              {step === 'email' ? "We'll send you a reset code" : step === 'otp' ? 'Check your email for the code' : 'Choose a strong password'}
            </p>
          </div>
        </div>

        {step === 'email' && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="ui-input"
              required
            />
            <button type="submit" disabled={loading} className="ui-button-primary w-full">
              {loading ? 'Sending...' : 'Send Reset Code'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              className="ui-input text-center text-2xl tracking-[0.3em]"
              maxLength={6}
              required
            />
            <button type="submit" disabled={loading} className="ui-button-primary w-full">
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="ui-input"
              required
            />
            <button type="submit" disabled={loading} className="ui-button-primary w-full">
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default ForgotPasswordPage
