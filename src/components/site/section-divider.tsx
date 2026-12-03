/** Visual boundary only; section headings keep the document structure. */
export function SectionDivider({ tone = 'paper' }: { tone?: 'orange' | 'paper' | 'teal' }) {
  return <div className={`section-divider section-divider--${tone}`} aria-hidden="true">
    <svg viewBox="0 0 1200 32" preserveAspectRatio="none" focusable="false"><path d="M0 16Q150 0 300 16T600 16T900 16T1200 16V32H0Z" /></svg>
  </div>;
}
