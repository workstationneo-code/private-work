export default function SetupRequiredPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand"><span className="auth-mark">c</span><span>clientflow<span className="brand-period">.</span></span></div>
        <p className="auth-eyebrow">CONFIGURATION REQUIRED</p>
        <h1>Workspace setup is not finished</h1>
        <p className="auth-description">The Clientflow database connection has not been configured yet. For security, the CRM is unavailable until its dedicated Supabase project and environment variables are connected.</p>
        <p className="auth-footnote">No client information is stored in this setup screen.</p>
      </section>
    </main>
  );
}
