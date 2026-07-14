/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navigation } from './components/layout/Navigation';
import { BudgetsTab } from './features/budgets/BudgetsTab';
import { ScheduleTab } from './features/schedule/ScheduleTab';
import { EmployeesTab } from './features/employees/EmployeesTab';
import { FinancialTab } from './features/financial/FinancialTab';
import { motion, AnimatePresence } from 'motion/react';
import { Hammer, Circle, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const USER_EMAIL = "Wevertonsilv012@gmail.com";

function AppContent() {
  const [activeTab, setActiveTab] = useState<string>('budgets');
  const { companyName, companyLogo } = useApp();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState<boolean>(false);

  React.useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      
      const isDismissed = sessionStorage.getItem('gesso_manager_install_dismissed');
      if (!isDismissed) {
        setShowInstallBanner(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShowInstallBanner(false);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installation outcome: ${outcome}`);
    setDeferredPrompt(null);
    setShowInstallBanner(false);
  };

  const handleDismissInstall = () => {
    setShowInstallBanner(false);
    sessionStorage.setItem('gesso_manager_install_dismissed', 'true');
  };

  // Seleção dinâmica do componente de tela
  const renderTabContent = () => {
    switch (activeTab) {
      case 'budgets':
        return <BudgetsTab />;
      case 'schedule':
        return <ScheduleTab />;
      case 'employees':
        return <EmployeesTab />;
      case 'financial':
        return <FinancialTab />;
      default:
        return <BudgetsTab />;
    }
  };

  return (
    <div className="min-h-screen bg-[#121212] text-[#ffffff] font-sans antialiased selection:bg-neon selection:text-black">
      
      {/* HEADER SUPERIOR - MOBILE ONLY */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#333333] bg-[#1e1e1e]/90 backdrop-blur-md px-4 py-3 md:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          {companyLogo ? (
            <div className="flex h-8 w-8 items-center justify-center rounded overflow-hidden border border-[#333333] bg-zinc-900">
              <img src={companyLogo} alt={companyName} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded bg-neon text-[#121212] neon-glow">
              <Hammer className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            {companyName === 'DrywallPro' ? (
              <h1 className="text-sm font-bold text-white tracking-tight uppercase">Drywall<span className="text-neon">Pro</span></h1>
            ) : (
              <h1 className="text-sm font-bold text-white tracking-tight uppercase truncate max-w-[150px]">{companyName}</h1>
            )}
          </div>
        </div>
        
        {/* Indicador de Status de Conexão (Local Storage) */}
        <div className="flex items-center gap-1.5 rounded bg-neon/10 border border-neon/20 px-2.5 py-1 text-[10px] font-bold uppercase text-neon tracking-wider">
          <Circle className="h-2 w-2 fill-neon text-neon animate-pulse" />
          Offline-First
        </div>
      </header>

      {/* DUAL MODE RESPONSIVE NAVIGATION */}
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} clientEmail={USER_EMAIL} />

      {/* MAIN CONTENT WORKSPACE */}
      <main className="md:pl-64 pt-4 md:pt-8 px-4 md:px-8 pb-24 md:pb-8 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* BANNER DE INSTALAÇÃO PWA MOBILE */}
      <AnimatePresence>
        {showInstallBanner && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-96 z-50 rounded-xl border border-neon/30 bg-[#1e1e1e] p-4 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 text-left animate-slide-up"
          >
            <div className="flex items-start gap-2.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-neon/10 text-neon border border-neon/20">
                <Hammer className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white leading-snug">Instalar Gesso Manager</h4>
                <p className="text-xs text-zinc-400 mt-0.5 leading-normal">
                  Acesse direto da tela inicial, use offline e economize bateria.
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleDismissInstall}
                className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#333333] bg-zinc-900 text-zinc-400 hover:text-white transition-colors focus:outline-none min-h-[48px] min-w-[48px] cursor-pointer"
                title="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                onClick={handleInstallClick}
                className="flex h-12 items-center justify-center rounded-lg bg-neon px-4 text-xs font-bold text-[#121212] hover:opacity-90 transition-opacity neon-glow focus:outline-none cursor-pointer min-h-[48px]"
              >
                Instalar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
