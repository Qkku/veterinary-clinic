const PAW_SHAPE = (
  <>
    <ellipse cx="6" cy="13" rx="3.5" ry="5" transform="rotate(-24 6 13)" />
    <ellipse cx="12.5" cy="7.5" rx="3.5" ry="5" transform="rotate(-8 12.5 7.5)" />
    <ellipse cx="20" cy="7.5" rx="3.5" ry="5" transform="rotate(8 20 7.5)" />
    <ellipse cx="26" cy="13" rx="3.5" ry="5" transform="rotate(24 26 13)" />
    <path d="M16 14.5c-4 0-5.2 3.7-8.5 6.2C2 25 6.5 30 11 28.5c2-.7 3.4-1.5 5-1.5s3 .8 5 1.5C25.5 30 30 25 24.5 20.7 21.2 18.2 20 14.5 16 14.5Z" />
  </>
);

export function PawIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" aria-hidden="true">
      {PAW_SHAPE}
    </svg>
  );
}

const SCALE = [1, 2, 3, 4, 5];

/** Read-only rating. Fractional values (averages) fill the last paw partially. */
export function PawRating({ value, size = 18 }) {
  const rating = Number(value);
  if (!Number.isFinite(rating) || rating <= 0) return <span className="muted">Нет оценок</span>;
  return (
    <span className="paws" role="img" aria-label={`Оценка ${rating.toFixed(1)} из 5`}>
      {SCALE.map((n) => (
        <span key={n} className="paw">
          <PawIcon size={size} />
          <span className="paw-fill" style={{ width: `${Math.max(0, Math.min(1, rating - n + 1)) * 100}%` }}>
            <PawIcon size={size} />
          </span>
        </span>
      ))}
    </span>
  );
}

export function PawRatingInput({ value, onChange, disabled }) {
  return (
    <div className="paws paws-input" role="radiogroup" aria-label="Оценка от 1 до 5">
      {SCALE.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={n === value}
          aria-label={`${n} из 5`}
          disabled={disabled}
          className={n <= value ? 'paw-button selected' : 'paw-button'}
          onClick={() => onChange(n)}
        >
          <PawIcon size={28} />
        </button>
      ))}
    </div>
  );
}
