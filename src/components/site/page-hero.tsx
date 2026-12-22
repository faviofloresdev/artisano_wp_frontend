export function PageHero({ eyebrow, title, text, children, tone = 'cream' }: { eyebrow?: string; title: string; text?: string; children?: React.ReactNode; tone?: 'cream' | 'orange' | 'teal' }) {
  return <section className={`page-hero page-hero--${tone} interior-hero`}>
    <div className="site-container interior-hero-content">

      <h1>{title}</h1>
      {text && <p className="hero-description">{text}</p>}
      {children && <div className="hero-actions">{children}</div>}
    </div>
  </section>;
}
