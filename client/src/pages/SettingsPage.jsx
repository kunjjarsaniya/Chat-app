import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUIStore } from '../store/useUIStore.js'
import { useAuthStore } from '../store/useAuthStore.js'

const sections = [
  { id: 'account', label: 'Account', icon: '👤' },
  { id: 'privacy', label: 'Privacy', icon: '🔒' },
  { id: 'notifications', label: 'Notifications', icon: '🔔' },
  { id: 'appearance', label: 'Appearance', icon: '🎨' },
  { id: 'wallpaper', label: 'Chat Wallpaper', icon: '🖼️' },
  { id: 'storage', label: 'Storage', icon: '💾' },
  { id: 'about', label: 'About', icon: 'ℹ️' },
]

const SettingsPage = () => {
  const [activeSection, setActiveSection] = useState('account')
  const { theme, toggleTheme } = useUIStore()
  const { authUser } = useAuthStore()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen px-3 py-3 pb-20 md:px-6 md:py-6 md:pb-6 3xl:px-8 3xl:py-8 4xl:px-10 4xl:py-10">
      <div className="mx-auto max-w-4xl 3xl:max-w-5xl 4xl:max-w-6xl">
        <div className="flex items-center gap-3 mb-4 md:hidden">
          <button onClick={() => navigate('/')} className="ui-button-secondary !min-h-10 !rounded-full !px-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="heading-font text-xl font-semibold text-[rgb(var(--text-primary))]">Settings</h1>
        </div>

        <div className="flex gap-4 3xl:gap-5 4xl:gap-6">
          <aside className="surface-panel hidden w-56 shrink-0 rounded-[24px] p-3 md:block 3xl:w-64 3xl:p-4 4xl:w-72 4xl:p-5">
            <h2 className="heading-font mb-4 px-3 text-lg font-semibold text-[rgb(var(--text-primary))] 3xl:text-xl 4xl:text-2xl">Settings</h2>
            <nav className="space-y-1">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={`w-full rounded-[14px] px-3 py-2.5 text-left text-sm transition-colors ${
                    activeSection === s.id
                      ? 'bg-[rgb(var(--brand-primary)/0.12)] text-[rgb(var(--brand-primary))] font-semibold'
                      : 'text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--surface-2)/0.5)] hover:text-[rgb(var(--text-primary))]'
                  }`}
                >
                  <span className="mr-2">{s.icon}</span>
                  {s.label}
                </button>
              ))}
            </nav>
          </aside>

          <div className="surface-panel-strong flex-1 rounded-[24px] p-5 sm:p-6 3xl:rounded-[28px] 3xl:p-8 4xl:rounded-[32px] 4xl:p-10">
            {activeSection === 'account' && (
              <div className="space-y-5">
                <h3 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">Account</h3>
                <div className="flex items-center gap-4 rounded-[20px] bg-[rgb(var(--surface-2)/0.46)] p-4">
                  <img src={authUser?.profilePic} alt="" className="h-16 w-16 rounded-full object-cover" />
                  <div>
                    <p className="font-semibold text-[rgb(var(--text-primary))]">{authUser?.fullName}</p>
                    <p className="text-sm text-[rgb(var(--text-secondary))]">{authUser?.email}</p>
                  </div>
                  <button onClick={() => navigate('/profile')} className="ui-button-secondary ml-auto !min-h-10 !rounded-full !px-4 !text-sm">
                    Edit
                  </button>
                </div>
                <div className="space-y-3 rounded-[20px] bg-[rgb(var(--surface-2)/0.46)] p-4">
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-sm font-medium text-[rgb(var(--text-primary))]">Email</p>
                      <p className="text-xs text-[rgb(var(--text-secondary))]">{authUser?.email}</p>
                    </div>
                    <span className="rounded-full bg-[rgb(var(--brand-primary)/0.15)] px-3 py-1 text-[11px] font-medium text-[rgb(var(--brand-primary))]">Verified</span>
                  </div>
                  <div className="h-px bg-[rgb(var(--border-subtle)/0.10)]" />
                  <div className="flex items-center justify-between py-2">
                    <div>
                      <p className="text-sm font-medium text-[rgb(var(--text-primary))]">Password</p>
                      <p className="text-xs text-[rgb(var(--text-secondary))]">Last changed 30 days ago</p>
                    </div>
                    <button className="text-sm text-[rgb(var(--brand-primary))] hover:underline">Change</button>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'privacy' && (
              <div className="space-y-5">
                <h3 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">Privacy</h3>
                <div className="space-y-4 rounded-[20px] bg-[rgb(var(--surface-2)/0.46)] p-4">
                  {[
                    { label: 'Last Seen', desc: 'Show when you were last active' },
                    { label: 'Profile Photo', desc: 'Who can see your profile photo' },
                    { label: 'Read Receipts', desc: 'Show when you read messages' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-[rgb(var(--text-primary))]">{item.label}</p>
                        <p className="text-xs text-[rgb(var(--text-secondary))]">{item.desc}</p>
                      </div>
                      <div className="h-6 w-11 rounded-full bg-[rgb(var(--brand-primary))] p-0.5 transition-colors">
                        <div className="h-5 w-5 rounded-full bg-white transition-transform" />
                      </div>
                    </div>
                  ))}
                </div>
                <button className="text-sm text-[rgb(var(--danger))] hover:underline">Delete my account</button>
              </div>
            )}

            {activeSection === 'appearance' && (
              <div className="space-y-5">
                <h3 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">Appearance</h3>
                <div className="rounded-[20px] bg-[rgb(var(--surface-2)/0.46)] p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-[rgb(var(--text-primary))]">Theme</p>
                      <p className="text-xs text-[rgb(var(--text-secondary))]">Switch between dark and light mode</p>
                    </div>
                    <div className="theme-toggle">
                      <button
                        type="button"
                        className={theme === 'dark' ? 'is-active' : ''}
                        onClick={() => theme !== 'dark' && toggleTheme()}
                      >
                        Dark
                      </button>
                      <button
                        type="button"
                        className={theme === 'light' ? 'is-active' : ''}
                        onClick={() => theme !== 'light' && toggleTheme()}
                      >
                        Light
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'wallpaper' && (
              <div className="space-y-5">
                <h3 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">Chat Wallpaper</h3>
                <p className="text-sm text-[rgb(var(--text-secondary))]">Choose a background for your chats</p>
                <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
                  {[
                    { name: 'Default', color: 'transparent' },
                    { name: 'Soft', color: '#F0F4F8' },
                    { name: 'Warm', color: '#FFF5E6' },
                    { name: 'Green', color: '#E8F5E9' },
                    { name: 'Blue', color: '#E3F2FD' },
                    { name: 'Purple', color: '#F3E5F5' },
                    { name: 'Pink', color: '#FCE4EC' },
                    { name: 'Dark', color: '#1A1A2E' },
                    { name: 'Navy', color: '#0D1B2A' },
                    { name: 'Teal', color: '#E0F2F1' },
                    { name: 'Amber', color: '#FFF8E1' },
                    { name: 'Slate', color: '#ECEFF1' },
                  ].map((wp) => {
                    const current = localStorage.getItem('mitrax_wallpaper') || '';
                    const isSelected = current === wp.color || (!current && wp.color === 'transparent');
                    return (
                      <button
                        key={wp.color}
                        onClick={() => localStorage.setItem('mitrax_wallpaper', wp.color === 'transparent' ? '' : wp.color)}
                        className={`relative flex flex-col items-center gap-2 rounded-[16px] p-3 transition-all ${
                          isSelected
                            ? 'ring-2 ring-[rgb(var(--brand-primary))] ring-offset-2 ring-offset-[rgb(var(--surface-panel-strong))]'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: wp.color === 'transparent' ? 'rgb(var(--surface-2))' : wp.color }}
                      >
                        {wp.color !== 'transparent' && (
                          <div className="h-12 w-full rounded-[10px]" style={{ backgroundColor: wp.color }} />
                        )}
                        {wp.color === 'transparent' && (
                          <div className="flex h-12 w-full items-center justify-center rounded-[10px] border-2 border-dashed border-[rgb(var(--border-subtle)/0.3)]">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--text-muted))" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                          </div>
                        )}
                        <span className="text-[10px] font-medium text-[rgb(var(--text-primary))]">{wp.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="space-y-5">
                <h3 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">Notifications</h3>
                <div className="space-y-4 rounded-[20px] bg-[rgb(var(--surface-2)/0.46)] p-4">
                  {[
                    { label: 'Message Notifications', desc: 'Get notified for new messages' },
                    { label: 'Group Notifications', desc: 'Notifications from groups' },
                    { label: 'Sound', desc: 'Play sound for notifications' },
                    { label: 'Preview', desc: 'Show message preview in notifications' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-[rgb(var(--text-primary))]">{item.label}</p>
                        <p className="text-xs text-[rgb(var(--text-secondary))]">{item.desc}</p>
                      </div>
                      <div className="h-6 w-11 rounded-full bg-[rgb(var(--brand-primary))] p-0.5 transition-colors">
                        <div className="h-5 w-5 rounded-full bg-white transition-transform" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'storage' && (
              <div className="space-y-5">
                <h3 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">Storage</h3>
                <div className="rounded-[20px] bg-[rgb(var(--surface-2)/0.46)] p-4">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="text-[rgb(var(--text-secondary))]">Used</span>
                    <span className="font-medium text-[rgb(var(--text-primary))]">12.3 MB</span>
                  </div>
                  <div className="h-2 rounded-full bg-[rgb(var(--surface-2))]">
                    <div className="h-2 w-1/4 rounded-full bg-[rgb(var(--brand-primary))]" />
                  </div>
                  <button className="mt-4 text-sm text-[rgb(var(--danger))] hover:underline">Clear all media cache</button>
                </div>
              </div>
            )}

            {activeSection === 'about' && (
              <div className="space-y-5">
                <h3 className="heading-font text-2xl font-semibold text-[rgb(var(--text-primary))]">About</h3>
                <div className="rounded-[20px] bg-[rgb(var(--surface-2)/0.46)] p-4">
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span className="text-[rgb(var(--text-secondary))]">Version</span><span>1.0.0</span></div>
                    <div className="h-px bg-[rgb(var(--border-subtle)/0.10)]" />
                    <div className="flex justify-between"><span className="text-[rgb(var(--text-secondary))]">App</span><span>MitraX</span></div>
                    <div className="h-px bg-[rgb(var(--border-subtle)/0.10)]" />
                    <div className="flex justify-between"><span className="text-[rgb(var(--text-secondary))]">Build</span><span>2026.05</span></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SettingsPage
