export default function ConfigErrorPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--bg, #f6f7f7)',
        color: 'var(--ink, #0b0f10)',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ maxWidth: 440, textAlign: 'center' }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Configuration required</h1>
        <p style={{ fontSize: 14, lineHeight: 1.5, color: '#647070' }}>
          This deployment is missing Supabase environment variables (
          <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>). Configure them before the app can start.
        </p>
      </div>
    </main>
  );
}
