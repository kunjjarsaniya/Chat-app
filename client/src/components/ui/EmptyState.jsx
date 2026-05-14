export default function EmptyState() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: 'var(--wa-bg-app)' }}>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ color: 'var(--wa-text-primary)', marginBottom: '8px' }}>MitraX Web</h2>
        <p style={{ color: 'var(--wa-text-muted)' }}>Send and receive messages privately.</p>
      </div>
    </div>
  );
}
