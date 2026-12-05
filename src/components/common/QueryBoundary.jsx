import { ErrorState, PageSkeleton } from './States';

/** Renders loading and error states for a useQuery result, then the children with data. */
export default function QueryBoundary({ query, skeleton = <PageSkeleton />, children }) {
  if (query.error && !query.data) {
    return <ErrorState description={query.error.message} onRetry={query.refetch} />;
  }
  if (query.loading && query.data === undefined) return skeleton;
  if (query.data === undefined) return skeleton;
  return children(query.data);
}
