import React, { useState } from 'react';
import { ToastProvider } from './components/ToastProvider';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConvoyProvider, useConvoy } from './context/ConvoyContext';

// Components
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AddBillModal } from './components/AddBillModal';
import { QRModal } from './components/QRModal';
import { SOSModal } from './components/SOSModal';
import { KickRiderModal } from './components/KickRiderModal';
import { PaymentModal } from './components/PaymentModal';
import { PhotoDetailModal } from './components/PhotoDetailModal';

// Pages
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { GroupSelectPage } from './pages/GroupSelectPage';
import { GroupDashboardPage } from './pages/GroupDashboardPage';

const AppContent = () => {
  const { user, loading } = useAuth();
  const { activeGroup } = useConvoy();
  const [authView, setAuthView] = useState('login'); // 'login' | 'register'

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span className="font-headline-sm text-label-md font-bold text-on-surface">Connecting to Wayfarer...</span>
        </div>
      </div>
    );
  }

  // 1. Not logged in -> Show Login or Register Page directly!
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-background font-body-md text-on-surface antialiased">
        <Navbar />
        <main className="flex-1 w-full pt-16 bg-background flex items-center justify-center">
          {authView === 'login' ? (
            <LoginPage onSwitchToRegister={() => setAuthView('register')} />
          ) : (
            <RegisterPage onSwitchToLogin={() => setAuthView('login')} />
          )}
        </main>
        <Footer />
      </div>
    );
  }

  // 2. Logged in, but hasn't selected or created a group -> Ask to Create or Join a Group!
  if (!activeGroup) {
    return (
      <div className="min-h-screen flex flex-col bg-background font-body-md text-on-surface antialiased">
        <Navbar />
        <main className="flex-1 w-full pt-16 bg-background">
          <GroupSelectPage />
        </main>
        <PaymentModal />
        <Footer />
      </div>
    );
  }

  // 3. Logged in with an active group -> Show Group Dashboard with real dynamic data!
  return (
    <div className="min-h-screen flex flex-col bg-background font-body-md text-on-surface antialiased">
      <Navbar />

      <main className="flex-1 w-full pt-16 bg-background">
        <GroupDashboardPage />
      </main>

      {/* Global Modals */}
      <AddBillModal />
      <QRModal />
      <SOSModal />
      <KickRiderModal />
      <PaymentModal />
      <PhotoDetailModal />

      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ConvoyProvider>
          <AppContent />
        </ConvoyProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
