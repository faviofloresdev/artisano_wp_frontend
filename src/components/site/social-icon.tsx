export function SocialIcon({ network }: { network: 'instagram' | 'facebook' }) {
  if (network === 'facebook') return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M14 22v-9h3l.5-4H14V6.5c0-1.15.4-1.5 1.6-1.5H18V1.4A24 24 0 0 0 14.8 1C11.6 1 10 2.9 10 6.1V9H7v4h3v9h4Z" /></svg>;
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
}
