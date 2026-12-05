import React, { useLayoutEffect } from 'react';
import { createBrowserRouter, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { AdminSidebar } from '../components/layout/AdminSidebar';
import ProtectedRoute from "../components/auth/ProtectedRoute";
import { AdminLogin } from '../pages/admin/AdminLogin';
import AdminProtectedRoute from '../components/auth/AdminProtectedRoute';
import UserOnlyRoute from '../components/auth/UserOnlyRoute';
// Storefront Pages
import { Home } from '../pages/storefront/Home';
import { Collections } from '../pages/storefront/Collections';
import { ProductDetails } from '../pages/storefront/ProductDetails';
import { Cart } from '../pages/storefront/Cart';
import { Login } from '../pages/storefront/Login';
import { Register } from '../pages/storefront/Register';
import { Profile } from '../pages/storefront/Profile';
import { OrderDetails } from '../pages/storefront/OrderDetails';

// Admin Pages
import { Dashboard } from '../pages/admin/Dashboard';
import { ProductManagement } from '../pages/admin/ProductManagement';
import { CreateProduct } from '../pages/admin/CreateProduct';
import { EditProduct } from '../pages/admin/EditProduct';
import { Orders } from '../pages/admin/Orders';

// Disables the global smooth scroll for the page-change jump so ScrollRestoration
// lands instantly; hash links (e.g. /#craft) keep the smooth animation.
// Must render before <ScrollRestoration /> so its layout effect runs first.
const InstantRouteScroll: React.FC = () => {
  const location = useLocation();

  useLayoutEffect(() => {
    if (location.hash) return;
    const html = document.documentElement;
    html.style.scrollBehavior = 'auto';
    const frame = requestAnimationFrame(() => {
      html.style.scrollBehavior = '';
    });
    return () => {
      cancelAnimationFrame(frame);
      html.style.scrollBehavior = '';
    };
  }, [location]);

  return null;
};

// Storefront Layout Wrapper
const StorefrontLayout: React.FC = () => (
  <div className="flex flex-col min-h-screen bg-background text-primary">
    <Header />
    <main className="flex-grow min-w-0">
      <Outlet />
    </main>
    <Footer />
    <InstantRouteScroll />
    <ScrollRestoration />
  </div>
);

// Admin Layout Wrapper
const AdminLayout: React.FC = () => (
  <div className="flex flex-col min-h-screen bg-background text-primary">
    <Header />
    <div className="flex flex-1">
      <AdminSidebar />
      <main className="flex-grow min-w-0">
        <Outlet />
      </main>
    </div>
    <InstantRouteScroll />
    <ScrollRestoration />
  </div>
);

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/",
    element: <StorefrontLayout />,
    children: [
      { index: true, element: <Home /> },
      {
        path: "collections",
        children: [
          { index: true, element: <Collections /> },
          { path: '/collections/:product_id', element: <ProductDetails /> }
        ]
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/profile", element: <Profile /> },
          { path: "/profile/orders/:orderId", element: <OrderDetails /> },
          {
            element: <UserOnlyRoute />,
            children: [
              { path: "/cart", element: <Cart /> },
            ]
          }
        ],
      },
    ]
  },
  {
    path: '/admin',
    element: <AdminProtectedRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'products', element: <ProductManagement /> },
          { path: 'orders', element: <Orders /> },
          { path: 'products/new', element: <CreateProduct /> },
          { path: 'products/:id/edit', element: <EditProduct /> },
        ],
      }
    ],
  },
]);
