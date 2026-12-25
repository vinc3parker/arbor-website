/** A page's opening on Honey, Arbor's own colour. Type on Honey is always Ink. */
export function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <header className="bg-honey pt-40 pb-16 text-ink sm:pt-48 sm:pb-20">
      <div className="site-container">
        <h1 className="type-display max-w-4xl">{title}</h1>
        <div className="mt-6 max-w-2xl type-body">{children}</div>
      </div>
    </header>
  );
}
