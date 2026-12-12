import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { EmptyState } from '../components/MessageBox';

export default function NotFoundScreen() {
  return (
    <>
      <Helmet>
        <title>Page not found · Loomline</title>
      </Helmet>
      <EmptyState
        icon="search"
        title="We couldn't find that page"
        action={
          <Link to="/" className="btn btn-primary">
            Back to the shop
          </Link>
        }
      >
        The link may be old, or the item may have been removed.
      </EmptyState>
    </>
  );
}
