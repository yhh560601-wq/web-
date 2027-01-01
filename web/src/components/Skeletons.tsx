export function PoemCardSkeleton() {
  return (
    <div className="poem-card poem-card--skeleton" aria-hidden="true">
      <div className="sk-row">
        <span className="skeleton sk-pill sk-w-12" />
        <span className="skeleton sk-circle" />
      </div>
      <span className="skeleton sk-line sk-w-30 sk-gap-top" />
      <span className="skeleton sk-title" />
      <span className="skeleton sk-line sk-w-24 sk-gap-small" />
      <div className="sk-gap-large" />
      <span className="skeleton sk-line sk-w-90" />
      <span className="skeleton sk-line sk-w-75" />
      <span className="skeleton sk-line sk-w-90" />
      <span className="skeleton sk-line sk-w-55" />
      <div className="sk-spacer" />
      <div className="sk-row">
        <span className="skeleton sk-pill sk-w-30" />
        <span className="skeleton sk-pill sk-w-12" />
      </div>
    </div>
  );
}

export function ThemeTileSkeleton() {
  return (
    <div className="theme-tile theme-tile--skeleton" aria-hidden="true">
      <div className="sk-row">
        <span className="skeleton sk-square" />
        <span className="skeleton sk-pill sk-w-18" />
      </div>
      <span className="skeleton sk-line sk-w-40 sk-gap-top" />
      <span className="skeleton sk-line sk-w-80 sk-gap-small" />
    </div>
  );
}

export function PoetCardSkeleton() {
  return (
    <div className="poet-card poet-card--skeleton" aria-hidden="true">
      <div className="sk-row">
        <span className="skeleton sk-monogram" />
        <div className="sk-col">
          <span className="skeleton sk-line sk-w-30" />
          <span className="skeleton sk-title sk-w-40" />
        </div>
      </div>
      <span className="skeleton sk-line sk-w-70 sk-gap-top" />
      <span className="skeleton sk-line sk-w-90 sk-gap-small" />
      <span className="skeleton sk-line sk-w-80" />
      <div className="sk-spacer" />
      <span className="skeleton sk-line sk-w-30" />
    </div>
  );
}

export function HomePoetSkeleton() {
  return (
    <div className="home-poet home-poet--skeleton" aria-hidden="true">
      <div className="sk-row">
        <span className="skeleton sk-circle sk-circle-lg" />
        <div className="sk-col">
          <span className="skeleton sk-line sk-w-30" />
          <span className="skeleton sk-title sk-w-40" />
        </div>
      </div>
      <span className="skeleton sk-line sk-w-90 sk-gap-top" />
      <span className="skeleton sk-line sk-w-70" />
      <span className="skeleton sk-line sk-w-30" />
    </div>
  );
}
