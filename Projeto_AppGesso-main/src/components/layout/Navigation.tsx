/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  FileSpreadsheet, 
  Calendar, 
  Users, 
  TrendingUp, 
  Hammer,
  UserCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  clientEmail?: string;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab, clientEmail }) => {
  const { companyName, companyLogo } = useApp();
  
  const menuItems = [
    { id: 'budgets', label: 'Orçamentos', icon: FileSpreadsheet },
    { id: 'schedule', label: 'Agenda & Obras', icon: Calendar },
    { id: 'employees', label: 'Equipe', icon: Users },
    { id: 'financial', label: 'Financeiro', icon: TrendingUp },
  ];

  return (
    <>
      {/* SIDEBAR - DESKTOP ONLY */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-[#333333] bg-[#1e1e1e] p-6 md:flex md:flex-col justify-between">
        <div className="space-y-6">
          {/* Brand/Logo */}
          <div className="flex items-center gap-3">
            {companyLogo ? (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg overflow-hidden border border-[#333333] bg-zinc-900">
                <img src={companyLogo} alt={companyName} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              </div>
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neon text-[#121212] neon-glow">
                <Hammer className="h-5 w-5 stroke-[2.5]" />
              </div>
            )}
            <div className="min-w-0">
              {companyName === 'DrywallPro' ? (
                <h1 className="text-lg font-bold tracking-tight text-white uppercase">
                  Drywall<span className="text-neon">Pro</span>
                </h1>
              ) : (
                <h1 className="text-base font-bold tracking-tight text-white uppercase truncate" title={companyName}>
                  {companyName}
                </h1>
              )}
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1 pt-4">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#2a2a2a] text-neon border-l-2 border-neon'
                      : 'text-[#a0aec0] hover:text-white hover:bg-[#2a2a2a]/40'
                  }`}
                >
                  <Icon className={`h-[18px] w-[18px] ${isActive ? 'text-neon' : 'text-[#a0aec0]'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Session Footer (Desktop) */}
        {clientEmail && (
          <div className="border-t border-[#333333] pt-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-neon/20 flex items-center justify-center text-neon border border-neon/30 font-bold text-sm">
              {clientEmail.substring(0, 2).toUpperCase()}
            </div>
            <div className="truncate flex flex-col">
              <span className="text-sm font-semibold text-white truncate">{clientEmail.split('@')[0]}</span>
              <span className="text-xs text-[#a0aec0]">Proprietário</span>
            </div>
          </div>
        )}
      </aside>

      {/* BOTTOM NAV - MOBILE ONLY */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#333333] bg-[#1e1e1e]/95 backdrop-blur-md px-2 py-1 md:hidden">
        <div className="flex justify-around items-center">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center flex-1 py-1.5 px-1 rounded-xl transition-all ${
                  isActive ? 'text-neon' : 'text-[#a0aec0]'
                }`}
              >
                <div className={`p-1 rounded-lg ${isActive ? 'bg-neon/15 text-neon' : 'text-[#a0aec0]'}`}>
                  <Icon className="h-5.5 w-5.5" />
                </div>
                <span className="text-[10px] font-medium mt-0.5 tracking-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
