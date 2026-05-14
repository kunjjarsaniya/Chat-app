export default function BottomNav() {
  return (
    <div style={{ background: 'var(--wa-bg-panel)', padding: '12px', display: 'flex', justifyContent: 'space-around', borderTop: '1px solid var(--wa-border)' }}>
      <button style={{ background: 'none', border: 'none', color: 'var(--wa-text-primary)' }}>Chats</button>
      <button style={{ background: 'none', border: 'none', color: 'var(--wa-text-muted)' }}>Status</button>
      <button style={{ background: 'none', border: 'none', color: 'var(--wa-text-muted)' }}>Calls</button>
      <button style={{ background: 'none', border: 'none', color: 'var(--wa-text-muted)' }}>Profile</button>
    </div>
  );
}
