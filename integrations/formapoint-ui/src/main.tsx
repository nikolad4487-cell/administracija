import {initializeBridge} from './lib/adminova-bridge';
await initializeBridge();
import React, { useEffect } from 'react';
const SeoCenter = React.lazy(() =>
  import('./pages/admin/seo-center').then((module) => ({ default: module.SeoCenter })),
);
const ContactInquiries = React.lazy(() =>
  import('./pages/admin/inquiries').then((module) => ({ default: module.ContactInquiries })),
);
const PlatformSettings = React.lazy(() =>
  import('./pages/admin/settings').then((module) => ({ default: module.PlatformSettings })),
);
const CatalogAdmin = React.lazy(() =>
  import('./pages/admin/catalog').then((module) => ({ default: module.CatalogAdmin })),
);
const ContentPages = React.lazy(() =>
  import('./pages/admin/content').then((module) => ({ default: module.ContentPages })),
);
const PortfolioAdmin = React.lazy(() =>
  import('./pages/admin/content').then((module) => ({ default: module.PortfolioAdmin })),
);
const NewsletterAdmin = React.lazy(() =>
  import('./pages/admin/newsletter').then((module) => ({ default: module.NewsletterAdmin })),
);
const AdminUsers = React.lazy(() =>
  import('./pages/admin/users').then((module) => ({ default: module.AdminUsers })),
);
const VisualIdentity = React.lazy(() =>
  import('./pages/admin/identity').then((module) => ({ default: module.VisualIdentity })),
);
const DiscountsAdmin = React.lazy(() =>
  import('./pages/admin/discounts').then((module) => ({ default: module.DiscountsAdmin })),
);
const DesignSystemPage = React.lazy(() =>
  import('./pages/design-system').then((module) => ({ default: module.DesignSystemPage })),
);
import ReactDOM from 'react-dom/client';
import { HashRouter as BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from './hooks/use-auth';
import { DashboardLayout, ProtectedRoute } from './components/layout';

import {
  DashboardPage,
  OrdersPage,
  OrderDetailPage,
  PaymentsPage,
  FilesPage,
  MessagesPage,
  NotificationsPage,
} from './pages/workspace';
const AdminServiceRoute = React.lazy(() =>
  import('./pages/admin').then((module) => ({ default: module.AdminServiceRoute })),
);
const CategoriesPage = React.lazy(() =>
  import('./pages/admin').then((module) => ({ default: module.CategoriesPage })),
);
const QuotesPage = React.lazy(() =>
  import('./pages/admin').then((module) => ({ default: module.QuotesPage })),
);
const AuditPage = React.lazy(() =>
  import('./pages/admin').then((module) => ({ default: module.AuditPage })),
);
const ReportsPage = React.lazy(() =>
  import('./pages/admin').then((module) => ({ default: module.ReportsPage })),
);
const AdminSupport = React.lazy(() =>
  import('./pages/admin').then((module) => ({ default: module.AdminSupport })),
);
import './index.css';
import './reference.css';
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15000, retry: 1, refetchOnWindowFocus: false } },
});
function NavigationEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.documentElement.dataset.formapointRoute = pathname;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="container section">
        <h1>Dogodila se pogreška.</h1>
        <p>Osvježite stranicu i pokušajte ponovno.</p>
        <button className="button button-primary" onClick={() => window.location.reload()}>
          Osvježi stranicu
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function App() {
  return (
    <>
      <NavigationEffects />
      <React.Suspense
        fallback={
          <div className="container section" role="status">
            Učitavanje…
          </div>
        }
      >
        <Routes>
          <Route element={<ProtectedRoute admin />}>
            <Route path="admin" element={<DashboardLayout admin />}>
              <Route index element={<DashboardPage admin />} />
              <Route path="narudzbe" element={<OrdersPage admin />} />
              <Route path="narudzbe/:id" element={<OrderDetailPage admin />} />
              <Route path="usluge" element={<CatalogAdmin />} />
              <Route path="usluge/nova" element={<AdminServiceRoute />} />
              <Route path="usluge/:id" element={<AdminServiceRoute />} />
              <Route path="stranice" element={<ContentPages />} />
              <Route path="portfolio" element={<PortfolioAdmin />} />
              <Route path="newsletter" element={<NewsletterAdmin />} />
              <Route path="vizualni-identitet" element={<VisualIdentity />} />
              <Route path="upiti" element={<ContactInquiries />} />
              <Route path="kategorije" element={<CategoriesPage />} />
              <Route path="ponude" element={<QuotesPage />} />
              <Route path="placanja" element={<PaymentsPage admin />} />
              <Route path="korisnici" element={<AdminUsers />} />
              <Route path="korisnici/:id" element={<AdminUsers />} />
              <Route path="kuponi" element={<DiscountsAdmin />} />
              <Route path="audit-log" element={<AuditPage />} />
              <Route path="izvjestaji" element={<ReportsPage />} />
              <Route path="seo" element={<SeoCenter />} />
              <Route path="postavke" element={<PlatformSettings />} />
              <Route path="dizajn-sustav" element={<DesignSystemPage />} />
              <Route path="poruke" element={<MessagesPage admin />} />
              <Route path="poruke/:id" element={<MessagesPage admin />} />
              <Route path="datoteke" element={<FilesPage />} />
              <Route path="podrska" element={<AdminSupport />} />
              <Route path="obavijesti" element={<NotificationsPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </React.Suspense>
    </>
  );
}
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
          <Toaster position="bottom-right" richColors closeButton />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
