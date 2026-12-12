import { Link } from 'react-router-dom';

export default function Pagination({ pages, page, to }) {
  if (!pages || pages < 2) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <Link key={n} to={to(n)} aria-current={Number(page) === n ? 'page' : undefined} aria-label={`Page ${n}`}>
          {n}
        </Link>
      ))}
    </nav>
  );
}
