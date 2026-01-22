import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Home } from './pages/Home';
import { Shop } from './pages/Shop';
import { ProductDetail } from './pages/ProductDetail';
import { BlindBagPage } from './pages/BlindBagPage';
import { VirtualWarehouse } from './pages/VirtualWarehouse';
import { Cart } from './pages/Cart';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { AdminDashboard } from './pages/AdminDashboard';
import { Profile } from './pages/Profile';
import { WarehouseCheckout } from './pages/WarehouseCheckout';
import { Collection } from './pages/Collection';
import { ShoppingBagDrawer } from './components/ShoppingBagDrawer';
import { BackToTop } from './components/BackToTop';
import { PageLoader } from './components/PageLoader';
import { ToastContainer } from './components/Toast';

const MainLayout = () => {
  const { currentView, isPageLoading } = useStore();

  const renderView = () => {
    switch (currentView) {
      case 'HOME':
        return <Home />;
      case 'SHOP':
        return <Shop />;
      case 'PRODUCT_DETAIL':
        return <ProductDetail />;
      case 'BLIND_BAG':
        return <BlindBagPage />;
      case 'WAREHOUSE':
        return <VirtualWarehouse />;
      case 'WAREHOUSE_CHECKOUT':
        return <WarehouseCheckout />;
      case 'CART':
        return <Cart />;
      case 'LOGIN':
        return <Login />;
      case 'REGISTER':
        return <Register />;
      case 'ADMIN_DASHBOARD':
        return <AdminDashboard />;
      case 'PROFILE':
        return <Profile />;
      case 'COLLECTION':
        return <Collection />;
      default:
        return <Home />;
    }
  };

  const { announcement, toasts, removeToast } = useStore();

  return (
    <div className="min-h-screen bg-white text-slate-900 relative">
      {/* Announcement Banner */}
      {announcement && announcement.isActive && (
        <div className={`w-full py-2 text-center text-sm font-bold text-white relative z-50 animate-slide-down ${announcement.type === 'WARNING' ? 'bg-red-500' : announcement.type === 'SUCCESS' ? 'bg-green-500' : 'bg-brand-600'}`}>
          {announcement.message}
        </div>
      )}

      {/* Navbar - Conditionally hidden for Admin Dashboard to give it full space, or kept if desired. Keeping it for now. */}
      {currentView !== 'ADMIN_DASHBOARD' && <Navbar />}

      <main className={`flex-grow ${currentView === 'ADMIN_DASHBOARD' ? 'h-screen' : ''} flex flex-col`}>
        {/* Page Transition Wrapper */}
        <div key={currentView} className="animate-fade-in flex-grow flex flex-col">
          {renderView()}
        </div>
      </main>

      {/* Global Components */}
      {isPageLoading && <PageLoader />}
      <ShoppingBagDrawer />
      <BackToTop />
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {currentView !== 'ADMIN_DASHBOARD' && currentView !== 'LOGIN' && currentView !== 'REGISTER' && (
        <footer className="bg-white border-t border-gray-200 mt-auto">
          <div className="max-w-7xl mx-auto py-12 px-4 overflow-hidden sm:px-6 lg:px-8">
            <p className="mt-8 text-center text-base text-gray-400">
              &copy; 2026 Dừa. Đã đăng ký bản quyền!
            </p>
          </div>
        </footer>
      )}
    </div>
  );
};

function App() {
  return (
    <StoreProvider>
      <MainLayout />
    </StoreProvider>
  );
}

export default App;