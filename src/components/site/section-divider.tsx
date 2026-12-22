import type { CSSProperties } from 'react';

const colors = { paper: 'var(--color-paper)', orange: 'var(--brand-orange)', teal: 'var(--brand-teal)', beige: 'var(--brand-beige)', wine: 'var(--brand-wine)', transparent: 'transparent' };
type Tone = keyof typeof colors;

/** The upper area continues the previous section; the wave fills the next one. */
export function SectionDivider({ from = 'transparent', to = 'paper' }: { from?: Tone; to?: Exclude<Tone, 'transparent'> }) {
  const style = { '--divider-from': colors[from], '--divider-to': colors[to] } as CSSProperties;
  return <div className="section-divider" style={style} data-from={from} data-to={to} aria-hidden="true">
    <svg viewBox="0 0 1200 80" preserveAspectRatio="none" focusable="false"><path d="M0 40C180 8 300 8 480 34S780 72 960 44S1140 20 1200 28V80H0Z" /></svg>
  </div>;
}
