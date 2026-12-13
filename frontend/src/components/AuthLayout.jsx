import Logo from './Logo';

/**
 * Two-panel layout for login and registration: the form on the left, a large
 * admission ticket on the right (hidden on small screens).
 */
export default function AuthLayout({ title, intro, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="my-auto w-full max-w-sm py-12">
          <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">{title}</h1>
          <p className="mt-2 text-ink-soft">{intro}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>

      <aside className="hidden items-center justify-center bg-ink p-12 lg:flex" aria-hidden="true">
        <div className="flex w-full max-w-md -rotate-6 rounded-2xl bg-ticket shadow-2xl">
          <div className="flex w-28 flex-col items-center justify-center rounded-l-2xl bg-signal py-10 text-white">
            <span className="text-sm font-medium">Row</span>
            <span className="font-display text-6xl font-extrabold leading-none">F</span>
            <span className="mt-4 text-sm font-medium">Seat</span>
            <span className="font-display text-6xl font-extrabold leading-none">12</span>
          </div>
          <div className="perforation flex [--notch:var(--color-ink)] flex-1 flex-col justify-between p-7">
            <p className="font-display text-4xl font-extrabold leading-[0.95] tracking-tight text-ink">
              Admit
              <br />
              one
            </p>
            <p className="mt-10 text-sm leading-relaxed text-ink-soft">
              Concerts, conferences, matches and plays. Pick your seats in a few taps and keep every ticket in one place.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
