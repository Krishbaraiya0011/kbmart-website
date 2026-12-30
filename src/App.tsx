import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { CartCheckoutPage } from './pages/CartCheckoutPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { OrdersPage } from './pages/OrdersPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ProductsPage } from './pages/ProductsPage.tsx';
import { AdminApp } from './pages/admin/AdminApp.tsx';

function AppRouter() {
  const { pathname } = useStore();

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <AdminApp />;
  }

  let page = <HomePage />;
  if (pathname === '/products' || pathname === '/products/') {
    page = <ProductsPage />;
  } else if (pathname.startsWith('/products/')) {
    const slug = decodeURIComponent(pathname.slice('/products/'.length).replace(/\/+$/, ''));
    page = <ProductDetailPage slug={slug} />;
  } else if (pathname === '/cart' || pathname === '/cart/') {
    page = <CartCheckoutPage />;
  } else if (pathname === '/orders' || pathname === '/orders/') {
    page = <OrdersPage />;
  } else if (pathname === '/about' || pathname === '/about/') {
    page = <AboutPage />;
  } else if (pathname === '/contact' || pathname === '/contact/') {
    page = <ContactPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5F9] text-[#0A0A0B] dark:bg-[#090D16] dark:text-[#F1F5F9] transition-colors duration-200">
      <Header />
      <div className="flex-1">{page}</div>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
