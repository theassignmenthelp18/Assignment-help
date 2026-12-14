import { lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import { RequireAuth } from './auth/AuthContext.jsx';
import { TOOLS } from './data/tools.js';
import { INFO_ROUTES } from './data/routes.js';
import { CITATION_STYLES } from './lib/citations.js';
import { ClientOnly } from './lib/navigation.jsx';
import { Loader } from './components/ui.jsx';

// Pages built from this browser tab's own data (drafts, results): rendered in the browser only.
const browserOnly = (page) => <ClientOnly fallback={<Loader block />}>{page}</ClientOnly>;

// Every page except the homepage loads on demand.
const SlugPage = lazy(() => import('./pages/SlugPage.jsx'));
const PolicyPage = lazy(() => import('./pages/PolicyPage.jsx'));
const InfoPage = lazy(() => import('./pages/InfoPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const PricingPage = lazy(() => import('./pages/PricingPage.jsx'));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage.jsx'));
const OffersPage = lazy(() => import('./pages/OffersPage.jsx'));
const WritersPage = lazy(() => import('./pages/WritersPage.jsx'));
const WriterProfilePage = lazy(() => import('./pages/WriterProfilePage.jsx'));
const SamplesPage = lazy(() => import('./pages/SamplesPage.jsx'));
const SampleDetailPage = lazy(() => import('./pages/SampleDetailPage.jsx'));
const AnswersPage = lazy(() => import('./pages/AnswersPage.jsx'));
const AnswerDetailPage = lazy(() => import('./pages/AnswerDetailPage.jsx'));
const BlogListPage = lazy(() => import('./pages/BlogListPage.jsx'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage.jsx'));
const ToolsIndexPage = lazy(() => import('./pages/ToolsIndexPage.jsx'));
const ToolPage = lazy(() => import('./pages/ToolPage.jsx'));
const ThesisResultPage = lazy(() => import('./pages/ThesisResultPage.jsx'));
const ReferencingPage = lazy(() => import('./pages/ReferencingPage.jsx'));
const ReferencingGeneratorPage = lazy(() => import('./pages/ReferencingGeneratorPage.jsx'));
const ReferencingGuidePage = lazy(() => import('./pages/ReferencingGuidePage.jsx'));
const ReferencingResultPage = lazy(() => import('./pages/ReferencingResultPage.jsx'));
const SearchPage = lazy(() => import('./pages/SearchPage.jsx'));
const SitemapPage = lazy(() => import('./pages/SitemapPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage.jsx'));
const OrderPage = lazy(() => import('./pages/order/OrderPage.jsx'));
const OrderSuccessPage = lazy(() => import('./pages/order/OrderSuccessPage.jsx'));
const DashboardLayout = lazy(() => import('./pages/dashboard/DashboardLayout.jsx'));
const DashboardHome = lazy(() => import('./pages/dashboard/DashboardHome.jsx'));
const OrdersPage = lazy(() => import('./pages/dashboard/OrdersPage.jsx'));
const OrderDetailPage = lazy(() => import('./pages/dashboard/OrderDetailPage.jsx'));
const WalletPage = lazy(() => import('./pages/dashboard/WalletPage.jsx'));
const ProfilePage = lazy(() => import('./pages/dashboard/ProfilePage.jsx'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />

        {/* Ordering and account */}
        <Route path="order" element={browserOnly(<OrderPage />)} />
        <Route path="order/success/:orderId" element={<RequireAuth><OrderSuccessPage /></RequireAuth>} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={browserOnly(<ResetPasswordPage />)} />
        <Route path="dashboard" element={<RequireAuth><DashboardLayout /></RequireAuth>}>
          <Route index element={<DashboardHome />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:orderId" element={<OrderDetailPage />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* The staff panel is a separate app at /admin (admin.html, src/admin). */}

        {/* Content (sitemaps: writers.xml, samples.xml, answers.xml, blogs.xml) */}
        <Route path="writers" element={<WritersPage />} />
        <Route path="writers/:slug" element={<WriterProfilePage />} />
        <Route path="free-samples" element={<SamplesPage />} />
        <Route path="free-samples/:slug" element={<SampleDetailPage />} />
        <Route path="answers" element={<AnswersPage />} />
        <Route path="answers/:slug" element={<AnswerDetailPage />} />
        <Route path="blog" element={<BlogListPage />} />
        <Route path="blog/:slug" element={<BlogPostPage />} />
        <Route path="blog/:category/:slug" element={<BlogPostPage />} />

        {/* Tools (others.xml) */}
        <Route path="tools" element={<ToolsIndexPage />} />
        {TOOLS.map((tool) => (
          <Route key={tool.slug} path={tool.slug} element={<ToolPage key={tool.slug} tool={tool} />} />
        ))}
        <Route path="thesis-statement-result" element={browserOnly(<ThesisResultPage />)} />
        <Route path="referencing" element={<ReferencingPage />} />
        <Route path="referencing-result" element={browserOnly(<ReferencingResultPage />)} />
        {CITATION_STYLES.map((s) => (
          <Route key={`${s.id}-gen`} path={`${s.id}-referencing-generator`} element={<ReferencingGeneratorPage key={s.id} styleId={s.id} />} />
        ))}
        {CITATION_STYLES.map((s) => (
          <Route key={`${s.id}-guide`} path={`${s.id}-referencing-guide`} element={<ReferencingGuidePage key={s.id} styleId={s.id} />} />
        ))}

        {/* Company and other pages (others.xml) */}
        <Route path="pricing" element={<PricingPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="offers" element={<OffersPage />} />
        <Route path="contact-us" element={<ContactPage />} />
        {INFO_ROUTES.map((r) => (
          <Route key={r.path} path={r.path.slice(1)} element={<InfoPage key={r.path} slug={r.path.slice(1)} />} />
        ))}
        <Route path="policies/:slug" element={<PolicyPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="sitemap" element={<SitemapPage />} />

        {/* 434 service, subject, city, country, hub and policy pages (services.xml) */}
        <Route path="us/:slug" element={<SlugPage region="us" />} />
        <Route path=":slug" element={<SlugPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
