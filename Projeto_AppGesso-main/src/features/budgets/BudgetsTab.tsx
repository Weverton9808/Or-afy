/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { BudgetCard } from './BudgetCard';
import { Modal } from '../../components/ui/Modal';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  MessageSquare, 
  Copy, 
  FileSpreadsheet, 
  Calculator, 
  MapPin, 
  Phone,
  FileDown,
  QrCode,
  Settings,
  Folder,
  RefreshCw,
  Upload,
  Download,
  AlertTriangle
} from 'lucide-react';
import { Budget } from '../../types';
import { generateBudgetPDF } from '../../utils/pdfGenerator';

export const BudgetsTab: React.FC = () => {
  const isIframe = typeof window !== 'undefined' && window.self !== window.top;

  const { 
    budgets, 
    addBudget, 
    updateBudget, 
    deleteBudget, 
    approveBudget, 
    rejectBudget,
    companyName,
    companyLogo,
    updateCompanyInfo,
    folderHandle,
    folderName,
    isFolderSupported,
    isSyncing,
    selectFolder,
    disconnectFolder,
    syncNow,
    exportBackupData,
    importBackupData
  } = useApp();
  
  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [budgetToDelete, setBudgetToDelete] = useState<string | null>(null);

  // Settings Panel states
  const [isPixSettingsOpen, setIsPixSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'company' | 'pix' | 'storage'>('company');
  
  // Company settings
  const [tempCompanyName, setTempCompanyName] = useState(companyName);
  const [tempCompanyLogo, setTempCompanyLogo] = useState(companyLogo);
  const [companySaved, setCompanySaved] = useState(false);

  React.useEffect(() => {
    setTempCompanyName(companyName);
    setTempCompanyLogo(companyLogo);
  }, [companyName, companyLogo]);

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempCompanyName.trim()) {
      alert('O nome da empresa não pode ser vazio.');
      return;
    }
    updateCompanyInfo(tempCompanyName, tempCompanyLogo);
    setCompanySaved(true);
    setTimeout(() => setCompanySaved(false), 2000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1.5 * 1024 * 1024) {
        alert('A imagem é muito grande. Escolha uma imagem de no máximo 1.5MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempCompanyLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = () => {
    setTempCompanyLogo('');
  };

  // PIX Config states
  const [pixKey, setPixKey] = useState(() => localStorage.getItem('gesso_manager_pix_key') || '');
  const [pixType, setPixType] = useState(() => localStorage.getItem('gesso_manager_pix_type') || 'Chave Aleatória');
  const [pixOwner, setPixOwner] = useState(() => localStorage.getItem('gesso_manager_pix_owner') || '');
  const [pixBank, setPixBank] = useState(() => localStorage.getItem('gesso_manager_pix_bank') || '');
  const [pixSaved, setPixSaved] = useState(false);

  const handleSavePix = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('gesso_manager_pix_key', pixKey);
    localStorage.setItem('gesso_manager_pix_type', pixType);
    localStorage.setItem('gesso_manager_pix_owner', pixOwner);
    localStorage.setItem('gesso_manager_pix_bank', pixBank);
    setPixSaved(true);
    setTimeout(() => setPixSaved(false), 2000);
  };

  // Form Fields
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  interface FormServiceItem {
    id: string;
    description: string;
    unit: 'm²' | 'ml';
    area: number | '';
    valuePerSquareMeter: number | '';
    materialCost: number | '';
    totalValue: number;
  }
  const [services, setServices] = useState<FormServiceItem[]>([]);

  // Real-time calculations for form preview
  const previewArea = services.reduce((sum, s) => sum + (Number(s.area) || 0), 0);
  const previewAreaM2 = services.filter(s => s.unit !== 'ml').reduce((sum, s) => sum + (Number(s.area) || 0), 0);
  const previewLengthMl = services.filter(s => s.unit === 'ml').reduce((sum, s) => sum + (Number(s.area) || 0), 0);
  const previewMaterial = services.reduce((sum, s) => sum + (Number(s.materialCost) || 0), 0);
  const previewTotal = services.reduce((sum, s) => sum + ((Number(s.area) || 0) * (Number(s.valuePerSquareMeter) || 0)), 0);
  const previewProfit = previewTotal - previewMaterial;
  const previewMargin = previewTotal > 0 ? (previewProfit / previewTotal) * 100 : 0;

  // Open Modal for New Budget
  const handleOpenNewModal = () => {
    setEditingBudget(null);
    setClientName('');
    setClientPhone('');
    setClientAddress('');
    setServiceDescription('');
    setServices([
      {
        id: `srv-${Date.now()}-0`,
        description: '',
        unit: 'm²',
        area: '',
        valuePerSquareMeter: '',
        materialCost: '',
        totalValue: 0,
      }
    ]);
    setIsModalOpen(true);
  };

  // Open Modal for Editing
  const handleOpenEditModal = (budget: Budget) => {
    setEditingBudget(budget);
    setClientName(budget.clientName);
    setClientPhone(budget.clientPhone);
    setClientAddress(budget.clientAddress);
    setServiceDescription(budget.serviceDescription);
    if (budget.services && budget.services.length > 0) {
      setServices(
        budget.services.map((s) => ({
          id: s.id,
          description: s.description,
          unit: s.unit || 'm²',
          area: s.area,
          valuePerSquareMeter: s.valuePerSquareMeter,
          materialCost: s.materialCost,
          totalValue: s.totalValue,
        }))
      );
    } else {
      setServices([
        {
          id: `srv-${Date.now()}-0`,
          description: budget.serviceDescription,
          unit: 'm²',
          area: budget.area,
          valuePerSquareMeter: budget.valuePerSquareMeter,
          materialCost: budget.materialCost,
          totalValue: budget.totalValue,
        }
      ]);
    }
    setIsModalOpen(true);
  };

  // Submit Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName) {
      alert('Por favor, preencha o nome do cliente.');
      return;
    }
    if (services.length === 0) {
      alert('Por favor, adicione pelo menos um serviço ao orçamento.');
      return;
    }
    if (services.some((s) => !s.description || s.area === '' || s.valuePerSquareMeter === '' || s.materialCost === '')) {
      alert('Por favor, preencha todos os campos obrigatórios de cada serviço.');
      return;
    }

    const mappedServices = services.map((s) => ({
      id: s.id,
      description: s.description,
      unit: s.unit || 'm²',
      area: Number(s.area),
      valuePerSquareMeter: Number(s.valuePerSquareMeter),
      materialCost: Number(s.materialCost),
      totalValue: Number(s.area) * Number(s.valuePerSquareMeter),
    }));

    // Se a descrição geral do orçamento estiver vazia, gera a partir dos serviços
    const finalDescription = serviceDescription.trim() || mappedServices.map((s) => s.description).join(', ');

    const budgetData = {
      clientName,
      clientPhone,
      clientAddress,
      serviceDescription: finalDescription,
      services: mappedServices,
      // Passamos os totais agregados (também recalculados no context) para compatibilidade completa de tipos
      area: mappedServices.reduce((sum, s) => sum + s.area, 0),
      valuePerSquareMeter: mappedServices.reduce((sum, s) => sum + s.area, 0) > 0 
        ? mappedServices.reduce((sum, s) => sum + s.totalValue, 0) / mappedServices.reduce((sum, s) => sum + s.area, 0) 
        : 0,
      materialCost: mappedServices.reduce((sum, s) => sum + s.materialCost, 0),
      status: editingBudget ? editingBudget.status : ('pending' as const),
    };

    if (editingBudget) {
      updateBudget(editingBudget.id, budgetData);
    } else {
      addBudget(budgetData);
    }
    setIsModalOpen(false);
  };

  // Format WhatsApp message
  const generateWhatsAppMessage = (budget: Budget) => {
    let servicesText = '';
    if (budget.services && budget.services.length > 0) {
      servicesText = budget.services
        .map(
          (s) =>
            `• *${s.description}* (${s.area} ${s.unit || 'm²'}): R$ ${s.totalValue.toLocaleString(
              'pt-BR',
              { minimumFractionDigits: 2 }
            )}`
        )
        .join('\n');
    } else {
      servicesText = `• *${budget.serviceDescription}* (${budget.area} m²): R$ ${budget.totalValue.toLocaleString(
        'pt-BR',
        { minimumFractionDigits: 2 }
      )}`;
    }

    const hasM2 = budget.services?.some(s => s.unit !== 'ml') || !budget.services;
    const hasMl = budget.services?.some(s => s.unit === 'ml');
    const areaM2 = budget.services?.filter(s => s.unit !== 'ml').reduce((sum, s) => sum + s.area, 0) ?? budget.area;
    const lengthMl = budget.services?.filter(s => s.unit === 'ml').reduce((sum, s) => sum + s.area, 0) ?? 0;

    let totalMeasureText = '';
    if (hasM2 && areaM2 > 0) totalMeasureText += `${areaM2} m²`;
    if (hasM2 && areaM2 > 0 && hasMl && lengthMl > 0) totalMeasureText += ' + ';
    if (hasMl && lengthMl > 0) totalMeasureText += `${lengthMl} ml`;
    if (!totalMeasureText) totalMeasureText = `${budget.area} m²`;

    // Obter dados do PIX
    const storedPixKey = localStorage.getItem('gesso_manager_pix_key') || '';
    const storedPixType = localStorage.getItem('gesso_manager_pix_type') || 'Chave Aleatória';
    const storedPixOwner = localStorage.getItem('gesso_manager_pix_owner') || '';
    const storedPixBank = localStorage.getItem('gesso_manager_pix_bank') || '';

    let paymentInfoText = '';
    if (storedPixKey) {
      const halfValue = budget.totalValue / 2;
      paymentInfoText = `\n\n*Condição de Pagamento (Entrada de 50%):*\n• *Sinal de Entrada:* R$ ${halfValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n• *Chave PIX (${storedPixType}):* ${storedPixKey}`;
      if (storedPixOwner) {
        paymentInfoText += `\n• *Beneficiário:* ${storedPixOwner}`;
      }
      if (storedPixBank) {
        paymentInfoText += `\n• *Banco:* ${storedPixBank}`;
      }
      paymentInfoText += `\n_O restante do valor (50%) será pago na conclusão do serviço._`;
    }

    return `Olá *${budget.clientName}*!\n\nSegue o orçamento detalhado para o seu serviço de gesso/drywall:\n\n*Serviços do Orçamento:*\n${servicesText}\n\n*Local:* ${budget.clientAddress}\n*Medida Estimada Total:* ${totalMeasureText}\n\n*VALOR TOTAL:* R$ ${budget.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}${paymentInfoText}\n\n_Ficamos à disposição para agendamento dos serviços ou esclarecimento de qualquer dúvida!_`;
  };

  // Copy Message to Clipboard
  const handleCopyToClipboard = (budget: Budget) => {
    const text = generateWhatsAppMessage(budget);
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(budget.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  // Send directly to WhatsApp API
  const handleSendWhatsApp = (budget: Budget) => {
    const cleanPhone = budget.clientPhone.replace(/\D/g, '');
    const text = encodeURIComponent(generateWhatsAppMessage(budget));
    const url = `https://api.whatsapp.com/send?phone=55${cleanPhone}&text=${text}`;
    window.open(url, '_blank', 'noreferrer');
  };

  // Filter budgets
  const filteredBudgets = budgets.filter((b) => {
    const matchesSearch = 
      b.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.serviceDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.clientAddress.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (statusFilter === 'all') return matchesSearch;
    return matchesSearch && b.status === statusFilter;
  });

  // KPIs
  const totalCount = budgets.length;
  const pendingCount = budgets.filter((b) => b.status === 'pending').length;
  const approvedValueSum = budgets
    .filter((b) => b.status === 'approved')
    .reduce((sum, b) => sum + b.totalValue, 0);

  return (
    <div className="space-y-6">
      {/* Header com Ação */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6 text-neon" />
            Orçamentos
          </h2>
          <p className="text-sm text-zinc-400">
            Gerencie, precifique por m² e envie propostas diretas aos clientes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsPixSettingsOpen(!isPixSettingsOpen)}
            className={`flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-xs font-bold uppercase tracking-wider transition-all focus:outline-none ${
              isPixSettingsOpen
                ? 'bg-zinc-800 text-neon border-neon/50'
                : 'bg-zinc-900 text-zinc-300 border-[#333333] hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Settings className="h-4 w-4 text-neon" />
            Configurações
          </button>
          <button
            onClick={handleOpenNewModal}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-neon px-5 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-all focus:outline-none uppercase tracking-wider"
          >
            <Plus className="h-4 w-4" />
            Novo Orçamento
          </button>
        </div>
      </div>

      {/* KPI Panel */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card hoverEffect={false} className="border-l-4 border-zinc-500">
          <CardContent className="flex items-center justify-between py-1">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Total Elaborados</p>
              <h3 className="text-2xl font-bold text-white mt-1">{totalCount}</h3>
            </div>
            <div className="rounded-lg bg-zinc-900 p-2 text-zinc-400">
              <Calculator className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect={false} className="border-l-4 border-amber-500">
          <CardContent className="flex items-center justify-between py-1">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Aguardando Aprovação</p>
              <h3 className="text-2xl font-bold text-amber-400 mt-1">{pendingCount}</h3>
            </div>
            <div className="rounded-lg bg-amber-950/20 p-2 text-amber-400">
              <Plus className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect={false} className="border-l-4 border-neon">
          <CardContent className="flex items-center justify-between py-1">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Faturamento Aprovado</p>
              <h3 className="text-2xl font-bold text-neon mt-1">
                R$ {approvedValueSum.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h3>
            </div>
            <div className="rounded-lg bg-neon/10 p-2 text-neon">
              <Check className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Painel de Configurações Geral */}
      <AnimatePresence>
        {isPixSettingsOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0, scale: 0.98 }}
            animate={{ height: 'auto', opacity: 1, scale: 1 }}
            exit={{ height: 0, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border border-neon/20 bg-zinc-950/60 p-5 shadow-2xl backdrop-blur-sm">
              <div className="flex items-center justify-between pb-3 border-b border-[#333333]/50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neon flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Configurações do Sistema
                </h3>
                <button
                  onClick={() => setIsPixSettingsOpen(false)}
                  className="rounded p-1 text-zinc-500 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Seletor de Abas */}
              <div className="flex flex-wrap gap-2 mt-4 mb-4 border-b border-[#333333]/35 pb-2">
                <button
                  type="button"
                  onClick={() => setSettingsTab('company')}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all focus:outline-none ${
                    settingsTab === 'company'
                      ? 'bg-neon/15 text-neon border-b-2 border-neon font-extrabold'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40'
                  }`}
                >
                  Dados da Empresa
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab('pix')}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all focus:outline-none ${
                    settingsTab === 'pix'
                      ? 'bg-neon/15 text-neon border-b-2 border-neon font-extrabold'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40'
                  }`}
                >
                  Dados do PIX (50%)
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab('storage')}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all focus:outline-none flex items-center gap-1.5 ${
                    settingsTab === 'storage'
                      ? 'bg-neon/15 text-neon border-b-2 border-neon font-extrabold'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40'
                  }`}
                >
                  <Folder className="h-3.5 w-3.5" />
                  Pasta Local & Backup
                </button>
              </div>

              <div className="pt-2">
                {settingsTab === 'company' && (
                  /* Form Dados da Empresa */
                  <form onSubmit={handleSaveCompany} className="space-y-4">
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Configure o <strong>nome</strong> e a <strong>logo</strong> da sua empresa. Eles serão aplicados no painel de navegação superior e lateral, nas mensagens enviadas aos clientes e na geração dos relatórios de PDF.
                    </p>
                    
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                          Nome da Empresa *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Gesso Art, Drywall Solution..."
                          value={tempCompanyName}
                          onChange={(e) => setTempCompanyName(e.target.value)}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-3 py-2.5 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                          Logo da Empresa
                        </label>
                        {tempCompanyLogo ? (
                          <div className="flex items-center gap-4">
                            <div className="relative h-14 w-14 rounded-lg overflow-hidden border border-[#333333] bg-zinc-900 flex items-center justify-center">
                              <img src={tempCompanyLogo} alt="Logo preview" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                            <button
                              type="button"
                              onClick={handleRemoveLogo}
                              className="rounded bg-red-950/20 border border-red-500/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/40 transition-colors focus:outline-none"
                            >
                              Remover Logo
                            </button>
                          </div>
                        ) : (
                          <div className="relative flex items-center justify-center rounded-lg border border-dashed border-[#333333] hover:border-neon/40 transition-colors p-3 bg-zinc-900/40">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleLogoUpload}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <div className="text-center py-1">
                              <p className="text-[11px] text-zinc-400">Clique para enviar imagem (PNG/JPG, máx. 1.5MB)</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      {companySaved && (
                        <span className="text-xs font-semibold text-neon flex items-center gap-1">
                          <Check className="h-4 w-4 animate-bounce" />
                          Salvo com sucesso!
                        </span>
                      )}
                      <button
                        type="submit"
                        className="rounded-lg bg-neon px-5 py-2 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-all focus:outline-none"
                      >
                        Salvar Dados da Empresa
                      </button>
                    </div>
                  </form>
                )}

                {settingsTab === 'pix' && (
                  /* Form Dados do PIX */
                  <form onSubmit={handleSavePix} className="space-y-4">
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Cadastre os dados do seu PIX para receber de seus clientes o pagamento de <strong>metade do valor (50%)</strong> como sinal de entrada para agendamento. Essas informações serão anexadas automaticamente às mensagens de WhatsApp e relatórios em PDF.
                    </p>
                    
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Tipo de Chave *
                        </label>
                        <select
                          required
                          value={pixType}
                          onChange={(e) => setPixType(e.target.value)}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-3 py-2 text-xs text-white focus:border-neon focus:outline-none"
                        >
                          <option value="CPF">CPF</option>
                          <option value="CNPJ">CNPJ</option>
                          <option value="Celular">Celular</option>
                          <option value="E-mail">E-mail</option>
                          <option value="Chave Aleatória">Chave Aleatória</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Chave PIX *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Insira a chave PIX"
                          value={pixKey}
                          onChange={(e) => setPixKey(e.target.value)}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Nome do Beneficiário
                        </label>
                        <input
                          type="text"
                          placeholder="Nome completo ou Razão Social"
                          value={pixOwner}
                          onChange={(e) => setPixOwner(e.target.value)}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Instituição Bancária
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Nubank, Itaú..."
                          value={pixBank}
                          onChange={(e) => setPixBank(e.target.value)}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      {pixSaved && (
                        <span className="text-xs font-semibold text-neon flex items-center gap-1">
                          <Check className="h-4 w-4 animate-bounce" />
                          Salvo com sucesso!
                        </span>
                      )}
                      <button
                        type="submit"
                        className="rounded-lg bg-neon px-5 py-2 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-all focus:outline-none"
                      >
                        Salvar Dados PIX
                      </button>
                    </div>
                  </form>
                )}

                {settingsTab === 'storage' && (
                  /* Pasta de Trabalho e Backup */
                  <div className="space-y-6 text-left">
                    {/* INFO MOBILE / APK ENVIRONMENT */}
                    <div className="rounded-xl border border-neon/30 bg-[#1e2e1e]/20 p-4 space-y-3">
                      <div className="flex items-center gap-2.5 text-neon">
                        <div className="rounded-full bg-neon/15 p-1.5">
                          <Folder className="h-4 w-4" />
                        </div>
                        <h4 className="text-xs font-extrabold uppercase tracking-widest">
                          Como funciona no Celular (APK / Mobile)
                        </h4>
                      </div>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        Este aplicativo foi desenvolvido com tecnologia <strong className="text-neon">Offline-First</strong> para rodar perfeitamente no seu celular!
                      </p>
                      <ul className="text-xs text-zinc-400 space-y-2 pl-4 list-disc marker:text-neon">
                        <li>
                          <strong className="text-zinc-200">Armazenamento Local Automático:</strong> Todas as informações inseridas (orçamentos, colaboradores, calendário, controle de caixa) são salvas instantaneamente no banco de dados interno do aplicativo no seu celular.
                        </li>
                        <li>
                          <strong className="text-zinc-200">100% Offline:</strong> Você pode usar o aplicativo no canteiro de obras ou na rua mesmo sem internet — ele continuará consumindo e salvando os dados normalmente.
                        </li>
                        <li>
                          <strong className="text-zinc-200">Segurança de Dados:</strong> Como os navegadores de celular bloqueiam a escrita direta em pastas externas de arquivos (por segurança do Android), recomendamos o uso do <strong className="text-neon">Backup Manual</strong> abaixo para salvar uma cópia de segurança fora do aparelho.
                        </li>
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neon mb-2 flex items-center gap-2">
                        <Folder className="h-4 w-4" />
                        Sincronizar Pasta Local (Apenas Computador)
                      </h4>
                      <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                        Se você também usa o sistema no computador, pode conectar uma pasta do sistema operacional. O sistema salvará as informações diretamente em arquivos .json.
                      </p>

                      {folderHandle ? (
                        <div className="rounded-lg border border-neon/30 bg-neon/5 p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-neon block">PASTA ATIVA CONECTADA</span>
                              <span className="text-sm font-bold text-white flex items-center gap-1.5 mt-0.5">
                                <Folder className="h-4 w-4 text-neon" />
                                {folderName}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/20 px-2.5 py-1 rounded border border-emerald-500/20">
                              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                              Sincronização Ativa
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2.5 pt-2 border-t border-neon/10">
                            <button
                              type="button"
                              onClick={syncNow}
                              disabled={isSyncing}
                              className="rounded-lg bg-neon px-4 py-2 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-all flex items-center gap-1.5 focus:outline-none"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                              {isSyncing ? 'Sincronizando...' : 'Sincronizar Agora'}
                            </button>
                            <button
                              type="button"
                              onClick={selectFolder}
                              className="rounded-lg border border-[#333333] bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors focus:outline-none"
                            >
                              Alterar Pasta
                            </button>
                            <button
                              type="button"
                              onClick={disconnectFolder}
                              className="rounded-lg border border-red-500/20 bg-red-950/10 px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-950/20 transition-colors focus:outline-none"
                            >
                              Desconectar Pasta
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed border-[#333333] bg-zinc-900/10 p-5 text-center space-y-4">
                          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950/80 border border-[#333333]">
                            <Folder className="h-5 w-5 text-zinc-400" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-white">Opção de selecionar pasta local no computador</p>
                            <p className="text-[11px] text-zinc-500 mt-1 max-w-md mx-auto leading-relaxed">
                              Permite sincronizar em tempo real com uma pasta no disco rígido. No celular, esta API de pastas do sistema não está disponível por segurança do Android.
                            </p>
                          </div>
                          {isFolderSupported ? (
                            <div className="space-y-3">
                              <button
                                type="button"
                                onClick={selectFolder}
                                className="mx-auto rounded-lg bg-neon px-5 py-2.5 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-all flex items-center gap-1.5 focus:outline-none"
                              >
                                <Folder className="h-4 w-4" />
                                Selecionar Pasta de Trabalho
                              </button>
                              
                              {isIframe && (
                                <div className="flex items-start gap-2.5 max-w-md mx-auto rounded-lg border border-yellow-500/20 bg-yellow-950/10 p-3 text-left">
                                  <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="text-[11px] font-bold text-yellow-400">Ambiente Iframe Detectado</p>
                                    <p className="text-[10px] text-zinc-300 leading-normal mt-0.5">
                                      Navegadores modernos não permitem selecionar pastas do sistema quando executados em iframes. Para usar a pasta sincronizada, por favor clique no botão <strong>"Abrir em nova aba"</strong> no topo do visualizador.
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 max-w-md mx-auto justify-center rounded-lg border border-yellow-500/20 bg-yellow-950/10 p-3 text-left">
                              <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0" />
                              <p className="text-[10px] text-yellow-400 leading-normal">
                                O seu navegador atual ou o ambiente sandbox de iframe não suporta o File System Access API. Use a opção de <strong>Cópia de Segurança Manual</strong> abaixo para baixar e restaurar os seus dados.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="border-t border-[#333333]/40 pt-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-neon mb-2 flex items-center gap-2">
                        <Download className="h-4 w-4" />
                        Cópia de Segurança Manual (Altamente Recomendado para APK)
                      </h4>
                      <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                        Baixe todo o seu banco de dados atual em um único arquivo de backup JSON no seu celular ou carregue um arquivo existente para restaurar todas as suas informações em qualquer celular ou computador.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-lg border border-[#333333] bg-zinc-950 p-4 space-y-3">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 block">EXPORTAR DADOS (Fazer Backup)</span>
                          <p className="text-[11px] text-zinc-400 leading-normal">
                            Gere e salve um arquivo contendo todo o estado atual do sistema (orçamentos, colaboradores, agenda, finanças e marca) no seu celular.
                          </p>
                          <button
                            type="button"
                            onClick={exportBackupData}
                            className="w-full rounded-lg bg-zinc-900 border border-[#333333] hover:bg-zinc-800 text-white py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 focus:outline-none transition-colors"
                          >
                            <Download className="h-4 w-4 text-neon" />
                            Fazer Backup Completo (.JSON)
                          </button>
                        </div>

                        <div className="rounded-lg border border-[#333333] bg-zinc-950 p-4 space-y-3">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 block">IMPORTAR DADOS (Restaurar)</span>
                          <p className="text-[11px] text-zinc-400 leading-normal">
                            Substitua todo o estado atual carregando um arquivo de backup (.json) gerado anteriormente por este sistema no seu celular.
                          </p>
                          <div className="relative">
                            <input
                              type="file"
                              accept=".json"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = async (event) => {
                                    try {
                                      const text = event.target?.result as string;
                                      const parsed = JSON.parse(text);
                                      if (window.confirm("Atenção! Ao importar este backup, todos os dados atuais do seu sistema serão substituídos por completo. Deseja continuar?")) {
                                        await importBackupData(parsed);
                                      }
                                    } catch (err) {
                                      alert("Erro ao ler o arquivo de backup. Verifique se o arquivo JSON é válido.");
                                    }
                                  };
                                  reader.readAsText(file);
                                }
                              }}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <div className="w-full rounded-lg bg-zinc-900 border border-[#333333] hover:bg-zinc-800 text-white py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                              <Upload className="h-4 w-4 text-neon" />
                              Restaurar Backup (.JSON)
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Busca e Filtros */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-surface p-4 rounded-xl border border-[#333333]">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Buscar por cliente, serviço ou endereço..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-[#333333] bg-zinc-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-neon focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`rounded-lg px-4 py-2.5 text-xs font-semibold transition-all uppercase tracking-wider ${
                statusFilter === filter
                  ? 'bg-zinc-800 text-neon border border-zinc-700'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-transparent'
              }`}
            >
              {filter === 'all' && 'Todos'}
              {filter === 'pending' && 'Pendentes'}
              {filter === 'approved' && 'Aprovados'}
              {filter === 'rejected' && 'Recusados'}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Orçamentos */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filteredBudgets.length > 0 ? (
          filteredBudgets.map((budget) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              copiedId={copiedId}
              approveBudget={approveBudget}
              rejectBudget={rejectBudget}
              onSendWhatsApp={handleSendWhatsApp}
              onDownloadPDF={generateBudgetPDF}
              onCopyToClipboard={handleCopyToClipboard}
              onOpenEdit={handleOpenEditModal}
              onConfirmDelete={setBudgetToDelete}
            />
          ))
         ) : (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center bg-surface rounded-xl border border-[#333333]">
            <Calculator className="h-12 w-12 text-zinc-600 mb-3" />
            <p className="text-zinc-400 font-medium">Nenhum orçamento encontrado.</p>
            <p className="text-xs text-zinc-500 mt-1">
              Refine sua pesquisa ou crie um novo orçamento clicando no botão acima.
            </p>
          </div>
        )}
      </div>

      {/* Modal de Cadastro / Edição */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBudget ? 'Editar Orçamento' : 'Novo Orçamento de Gesso/Drywall'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Nome do Cliente *
              </label>
              <input
                type="text"
                required
                placeholder="Ex: João da Silva"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                WhatsApp / Celular
              </label>
              <input
                type="text"
                placeholder="Ex: (11) 99999-9999"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Endereço da Obra *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Rua das Flores, 123 - Apt 402, Centro - São Paulo/SP"
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
            />
          </div>

          {/* SEÇÃO DE SERVIÇOS DENTRO DO ORÇAMENTO */}
          <div className="space-y-3 border border-[#333333] p-4 rounded-xl bg-surface">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold uppercase tracking-wider text-neon flex items-center gap-1.5">
                <Calculator className="h-4 w-4" />
                Serviços do Orçamento *
              </h5>
              <button
                type="button"
                onClick={() => {
                  setServices((prev) => [
                    ...prev,
                    {
                      id: `srv-${Date.now()}-${prev.length}`,
                      description: '',
                      unit: 'm²',
                      area: '',
                      valuePerSquareMeter: '',
                      materialCost: '',
                      totalValue: 0,
                    },
                  ]);
                }}
                className="flex items-center gap-1 rounded bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1.5 text-[11px] font-bold text-neon transition-all cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Adicionar Serviço
              </button>
            </div>

            <div className="space-y-4 max-h-[250px] overflow-y-auto pr-1">
              {services.map((srv, index) => {
                const srvTotal = (Number(srv.area) || 0) * (Number(srv.valuePerSquareMeter) || 0);
                return (
                  <div key={srv.id} className="p-3 bg-zinc-950 rounded-lg border border-[#333333]/80 space-y-2">
                    {/* Header do item do serviço */}
                    <div className="flex items-center justify-between border-b border-[#333333]/40 pb-1.5">
                      <span className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider">
                        Serviço #{index + 1}
                      </span>
                      {services.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setServices((prev) => prev.filter((s) => s.id !== srv.id));
                          }}
                          className="text-zinc-500 hover:text-red-400 transition-colors p-1"
                          title="Remover este serviço"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Descrição e Unidade */}
                    <div className="grid grid-cols-4 gap-2">
                      <div className="col-span-3">
                        <label className="block text-[9px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Descrição do Serviço *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ex: Forro acartonado, Sanca de gesso..."
                          value={srv.description}
                          onChange={(e) => {
                            const val = e.target.value;
                            setServices((prev) =>
                              prev.map((s) => (s.id === srv.id ? { ...s, description: val } : s))
                            );
                          }}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-2 py-1.5 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>
                      <div className="col-span-1">
                        <label className="block text-[9px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Unidade *
                        </label>
                        <select
                          value={srv.unit || 'm²'}
                          onChange={(e) => {
                            const val = e.target.value as 'm²' | 'ml';
                            setServices((prev) =>
                              prev.map((s) => (s.id === srv.id ? { ...s, unit: val } : s))
                            );
                          }}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-2 py-1.5 text-xs text-white focus:border-neon focus:outline-none"
                        >
                          <option value="m²">m²</option>
                          <option value="ml">ml</option>
                        </select>
                      </div>
                    </div>

                    {/* Área/Comp, Preço m2/ml, Custo Material */}
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[9px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          {srv.unit === 'ml' ? 'Comp. (ml) *' : 'Área (m²) *'}
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          step="any"
                          placeholder={srv.unit === 'ml' ? 'Ex: 15' : 'Ex: 25'}
                          value={srv.area}
                          onChange={(e) => {
                            const val = e.target.value === '' ? '' : Number(e.target.value);
                            setServices((prev) =>
                              prev.map((s) => {
                                if (s.id !== srv.id) return s;
                                const areaVal = val === '' ? 0 : Number(val);
                                const vpm = s.valuePerSquareMeter === '' ? 0 : Number(s.valuePerSquareMeter);
                                return {
                                  ...s,
                                  area: val,
                                  totalValue: areaVal * vpm,
                                };
                              })
                            );
                          }}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-2 py-1 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[9px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          {srv.unit === 'ml' ? 'R$ / ml *' : 'R$ / m² *'}
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          step="any"
                          placeholder="Ex: 110"
                          value={srv.valuePerSquareMeter}
                          onChange={(e) => {
                            const val = e.target.value === '' ? '' : Number(e.target.value);
                            setServices((prev) =>
                              prev.map((s) => {
                                if (s.id !== srv.id) return s;
                                const areaVal = s.area === '' ? 0 : Number(s.area);
                                const vpm = val === '' ? 0 : Number(val);
                                return {
                                  ...s,
                                  valuePerSquareMeter: val,
                                  totalValue: areaVal * vpm,
                                };
                              })
                            );
                          }}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-2 py-1 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[9px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                          Custo Mat. *
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          step="any"
                          placeholder="Ex: 750"
                          value={srv.materialCost}
                          onChange={(e) => {
                            const val = e.target.value === '' ? '' : Number(e.target.value);
                            setServices((prev) =>
                              prev.map((s) => (s.id === srv.id ? { ...s, materialCost: val } : s))
                            );
                          }}
                          className="w-full rounded border border-[#333333] bg-zinc-900 px-2 py-1 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[10px] text-zinc-500 pt-1 font-medium border-t border-[#333333]/30">
                      <span>Total do Serviço:</span>
                      <span className="font-bold text-white">
                        R$ {srvTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Observações Gerais / Descrição do Orçamento
            </label>
            <textarea
              rows={2}
              placeholder="Ex: Condições de pagamento, prazos de entrega, ou observações específicas. (Se deixado vazio, será preenchido com a lista de serviços)"
              value={serviceDescription}
              onChange={(e) => setServiceDescription(e.target.value)}
              className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2 text-xs text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
            />
          </div>

          {/* Precificação e cálculos dinâmicos */}
          <div className="bg-zinc-950 p-4 rounded-xl border border-[#333333] space-y-3">
            <h5 className="text-xs font-bold uppercase tracking-wider text-neon">Resumo de Custos e Lucro</h5>
            
            <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
              <div className="bg-zinc-900/40 p-1.5 rounded border border-[#333333]/40 flex flex-col justify-center">
                <span className="text-zinc-500 block uppercase font-medium">Quantidade Total</span>
                <span className="text-xs font-bold text-white leading-tight">
                  {previewAreaM2 > 0 && <span>{previewAreaM2} m²</span>}
                  {previewAreaM2 > 0 && previewLengthMl > 0 && <span> + </span>}
                  {previewLengthMl > 0 && <span>{previewLengthMl} ml</span>}
                  {previewAreaM2 === 0 && previewLengthMl === 0 && <span>0</span>}
                </span>
              </div>
              <div className="bg-zinc-900/40 p-1.5 rounded border border-[#333333]/40 flex flex-col justify-center">
                <span className="text-zinc-500 block uppercase font-medium">R$ / un Médio</span>
                <span className="text-xs font-bold text-white">
                  R$ {(previewArea > 0 ? previewTotal / previewArea : 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
                </span>
              </div>
              <div className="bg-zinc-900/40 p-1.5 rounded border border-[#333333]/40 flex flex-col justify-center">
                <span className="text-zinc-500 block uppercase font-medium">Material Total</span>
                <span className="text-xs font-bold text-red-400">R$ {previewMaterial.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Resultado em tempo real */}
            <div className="grid grid-cols-2 gap-2 border-t border-[#333333] pt-3 mt-1 text-xs">
              <div className="bg-zinc-900/60 p-2 rounded-lg">
                <span className="text-zinc-500 font-medium block">VALOR TOTAL ACUMULADO</span>
                <span className="text-base font-extrabold text-white">
                  R$ {previewTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-zinc-900/60 p-2 rounded-lg">
                <span className="text-zinc-500 font-medium block">LUCRO ESTIMADO CONSOLIDADO</span>
                <span className={`text-base font-extrabold ${previewProfit >= 0 ? 'text-neon' : 'text-red-400'}`}>
                  R$ {previewProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  {previewTotal > 0 && (
                    <span className="text-[10px] font-semibold block text-zinc-400">Margem: {previewMargin.toFixed(0)}%</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[#333333] pt-4 mt-6">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg bg-[#121212] border border-[#333333] px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-neon px-5 py-2.5 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-colors"
            >
              {editingBudget ? 'Salvar Alterações' : 'Criar Orçamento'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal de Confirmação de Exclusão */}
      <AnimatePresence>
        {budgetToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md rounded-xl border border-red-500/20 bg-zinc-950 p-6 shadow-2xl"
            >
              <div className="flex items-center gap-3 text-red-400 pb-3 border-b border-[#333333]/40">
                <Trash2 className="h-5 w-5" />
                <h3 className="text-sm font-bold uppercase tracking-wider">Confirmar Exclusão</h3>
              </div>
              
              <div className="py-4">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Tem certeza que deseja excluir este orçamento permanentemente? 
                  <strong className="text-red-400 block mt-1">Todas as obras agendadas e escalas vinculadas a este orçamento também serão removidas.</strong>
                  Esta ação não pode ser desfeita.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#333333]/40">
                <button
                  type="button"
                  onClick={() => setBudgetToDelete(null)}
                  className="rounded-lg border border-[#333333] bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors focus:outline-none"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteBudget(budgetToDelete);
                    setBudgetToDelete(null);
                  }}
                  className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 transition-colors focus:outline-none"
                >
                  Excluir Permanentemente
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
