import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { EmptyState } from '../components/ui';
import ui from '../components/ui.module.css';
import { foundationDe as copy } from '../content/foundation-de';
import { createDemoSource } from '../data/demo-source';
import type { StudioDataSource } from '../domain/types';
import { Landing } from '../pages/Landing';
import { DemoLogin } from '../pages/DemoLogin';
import { LegalPage } from '../pages/Legal';
import { DemoSessionProvider } from './DemoSessionProvider';
import { useDemoSession } from './demo-session-context';
import { FoundationLayout } from './FoundationLayout';
import { routes } from './routes';
import { StudioApplication } from './StudioApplication';
import { PageMetadata } from './PageMetadata';
type SourceFactory = () => StudioDataSource;
export function App({
  createSource = createDemoSource,
}: { createSource?: SourceFactory } = {}) {
  return (
    <DemoSessionProvider createSource={createSource}>
      <ApplicationRoutes />
      <PageMetadata />
    </DemoSessionProvider>
  );
}

function DemoWorkspace() {
  const { session } = useDemoSession();
  const location = useLocation();
  if (!session)
    return (
      <Navigate
        to={
          routes.login +
          '?next=' +
          encodeURIComponent(location.pathname + location.search)
        }
        replace
      />
    );
  return (
    <StudioApplication
      key={session.id}
      source={session.source}
      initialNotice={session.notice}
    />
  );
}

function ApplicationRoutes() {
  return (
    <Routes>
      <Route path={routes.home} element={<Landing />} />
      <Route path={routes.impressum} element={<LegalPage page="impressum" />} />
      <Route path={routes.privacy} element={<LegalPage page="privacy" />} />
      <Route element={<FoundationLayout />}>
        <Route
          path="*"
          element={
            <EmptyState
              headingLevel={1}
              title={copy.notFoundTitle}
              body={copy.notFoundBody}
              action={
                <Link className={ui.secondary} to={routes.home}>
                  {copy.backHome}
                </Link>
              }
            />
          }
        />
      </Route>
      <Route path={routes.login} element={<DemoLogin />} />
      <Route path="/app/*" element={<DemoWorkspace />} />
    </Routes>
  );
}
