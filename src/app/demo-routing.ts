import { routes } from './routes';

export function demoReturnPath(value: string | null): string {
  if (!value || value.length > 2000 || value.includes('#'))
    return routes.dashboard;
  const base = 'https://studioflow.invalid';
  try {
    const url = new URL(value, base);
    if (
      url.origin !== base ||
      (url.pathname !== routes.dashboard &&
        !url.pathname.startsWith(routes.dashboard + '/'))
    )
      return routes.dashboard;
    return url.pathname + url.search;
  } catch {
    return routes.dashboard;
  }
}
