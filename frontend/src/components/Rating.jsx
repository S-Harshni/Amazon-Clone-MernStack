import { useId } from 'react';

function Star({ fill }) {
  const id = useId();
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fill * 100}%`} stopColor="currentColor" />
          <stop offset={`${fill * 100}%`} stopColor="currentColor" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
    </svg>
  );
}

export default function Rating({ rating = 0, numReviews, caption }) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  const fills = [1, 2, 3, 4, 5].map((n) => (value >= n ? 1 : value >= n - 0.5 ? 0.5 : 0));
  const label =
    caption !== undefined
      ? `${value} stars${caption ? ` ${caption}` : ''}`
      : `Rated ${value.toFixed(1)} out of 5 from ${numReviews} review${numReviews === 1 ? '' : 's'}`;
  return (
    <span className="rating" role="img" aria-label={label}>
      {fills.map((f, i) => (
        <Star key={i} fill={f} />
      ))}
      {caption !== undefined ? (
        caption && <span className="rating-caption">{caption}</span>
      ) : (
        <span className="rating-caption">
          {numReviews ? `${value.toFixed(1)} · ${numReviews} review${numReviews === 1 ? '' : 's'}` : 'No reviews yet'}
        </span>
      )}
    </span>
  );
}
