import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import MainLayout from './layouts/MainLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { ErrorBoundary } from './components/Skeletons';

import LandingPage from './pages/LandingPage';
import { LoginPage, RegisterPage, ForgotPasswordPage } from './pages/AuthPages';
import BrowseAuctionsPage from './pages/BrowseAuctionsPage';
import ProvidersDirectoryPage from './pages/ProvidersDirectoryPage';
import ProviderPublicProfilePage from './pages/ProviderPublicProfilePage';
import AuctionDetailPage from './pages/AuctionDetailPage';
import {
  CustomerDashboardPage,
  PostRequirementPage,
  MyRequirementsPage,
} from './pages/CustomerPages';
import {
  ProviderDashboardPage,
  ProviderBidsPage,
  ProviderWatchlistPage,
  ProviderProfileEditPage,
} from './pages/ProviderPages';
import { OrdersListPage, OrderDetailPage } from './pages/OrderPages';
import MessagesPage from './pages/MessagesPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import {
  AdminDashboardPage,
  AdminVerificationsPage,
  AdminUsersPage,
  AdminAuctionsPage,
  AdminCategoriesPage,
  AdminDisputesPage,
  AdminSettingsPage,
} from './pages/AdminPages';
import NotFoundPage from './pages/NotFoundPage';

import api from './services/api';
import { useAuthStore } from './store/useAuthStore';
import { useAppStore } from './store/useAppStore';
import { connectSocket, getSocket } from './services/socket';

export default function App() {
  const { accessToken, setAuth, clearAuth, setBootstrapping } = useAuthStore();
  const { setUnreadNotifications, incrementUnread } = useAppStore();

  useEffect(() => {
    if (!accessToken) {
      setBootstrapping(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => {
        const { user, providerProfile, unreadNotifications } = res.data.data;
        setAuth({ user, providerProfile, accessToken });
        setUnreadNotifications(unreadNotifications || 0);
        connectSocket(accessToken);
      })
      .catch(() => {
        clearAuth();
      });
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    const socket = getSocket();
    const onNotif = (notif) => {
      incrementUnread();
      toast(notif.title, { icon: '🔔' });
    };
    socket.on('notification:new', onNotif);
    return () => socket.off('notification:new', onNotif);
  }, [accessToken]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Routes>
          {/* Public Routes */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/browse" element={<BrowseAuctionsPage />} />
            <Route path="/providers" element={<ProvidersDirectoryPage />} />
            <Route path="/providers/:id" element={<ProviderPublicProfilePage />} />
            <Route path="/auctions/:id" element={<AuctionDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Authenticated Dashboard Routes */}
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            {/* Customer */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute roles={['customer']}>
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/post"
              element={
                <ProtectedRoute roles={['customer']}>
                  <PostRequirementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/requirements"
              element={
                <ProtectedRoute roles={['customer']}>
                  <MyRequirementsPage />
                </ProtectedRoute>
              }
            />

            {/* Provider */}
            <Route
              path="/provider/dashboard"
              element={
                <ProtectedRoute roles={['provider']}>
                  <ProviderDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/provider/bids"
              element={
                <ProtectedRoute roles={['provider']}>
                  <ProviderBidsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/provider/watchlist"
              element={
                <ProtectedRoute roles={['provider']}>
                  <ProviderWatchlistPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/provider/profile"
              element={
                <ProtectedRoute roles={['provider']}>
                  <ProviderProfileEditPage />
                </ProtectedRoute>
              }
            />

            {/* Shared Auth Routes */}
            <Route path="/orders" element={<OrdersListPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />

            {/* Admin */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/verifications"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminVerificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/auctions"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminAuctionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminCategoriesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/disputes"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDisputesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminSettingsPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
