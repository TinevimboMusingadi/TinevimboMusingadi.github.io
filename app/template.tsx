import type { ReactNode } from 'react';

// Ink-wash page turn on every navigation. Pure CSS, so the page is never hidden waiting for JavaScript.
export default function Template({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="page-wipe" />
      <div className="page-enter">{children}</div>
    </>
  );
}
