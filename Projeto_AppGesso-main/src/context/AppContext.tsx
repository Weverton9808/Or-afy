/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Budget, Employee, WorkEvent, Transaction } from '../types';
import { storageService, calculateDaysBetween } from '../services/storage';
import { 
  isFileSystemSupported, 
  getHandleFromIndexedDB, 
  saveHandleToIndexedDB, 
  clearHandleFromIndexedDB, 
  verifyPermission, 
  saveAllToFolder, 
  readAllFromFolder 
} from '../services/localFolder';

interface EmployeeHistoryItem {
  eventId: string;
  title: string;
  startDate: string;
  endDate: string;
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
  days: number;
  earned: number;
}

interface EmployeeHistory {
  totalDays: number;
  totalEarned: number;
  works: EmployeeHistoryItem[];
}

interface FinancialSummary {
  totalRevenue: number;     // Receita bruta (Orçamentos Aprovados + Transações de Entrada)
  materialCosts: number;    // Custo de Materiais (Orçamentos Aprovados + Transações de Custo de Material)
  laborCosts: number;       // Custo de Mão de Obra (Diárias calculadas da agenda)
  otherExpenses: number;    // Outras despesas administrativas/operacionais
  totalExpenses: number;    // Total de custos/despesas
  netProfit: number;        // Lucro Líquido Real (Receita - Total de despesas)
  profitMargin: number;     // Margem de lucro líquido (%)
}

interface AppContextType {
  budgets: Budget[];
  employees: Employee[];
  events: WorkEvent[];
  transactions: Transaction[];
  companyName: string;
  companyLogo: string;
  updateCompanyInfo: (name: string, logo: string) => void;
  addBudget: (budget: Omit<Budget, 'id' | 'createdAt' | 'totalValue' | 'estimatedProfit'>) => void;
  updateBudget: (id: string, budget: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;
  approveBudget: (id: string) => void;
  rejectBudget: (id: string) => void;
  addEmployee: (employee: Omit<Employee, 'id'>) => void;
  updateEmployee: (id: string, employee: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;
  addEvent: (event: Omit<WorkEvent, 'id'>) => void;
  updateEvent: (id: string, event: Partial<WorkEvent>) => void;
  deleteEvent: (id: string) => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  getEmployeeHistory: (employeeId: string) => EmployeeHistory;
  financialSummary: FinancialSummary;
  
  // Local Directory Fields
  folderHandle: FileSystemDirectoryHandle | null;
  folderName: string;
  isFolderSupported: boolean;
  isSyncing: boolean;
  selectFolder: () => Promise<boolean>;
  disconnectFolder: () => Promise<void>;
  syncNow: () => Promise<void>;
  exportBackupData: () => void;
  importBackupData: (jsonData: any) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [budgets, setBudgets] = useState<Budget[]>(() => {
    return typeof window !== 'undefined' ? storageService.getBudgets() : [];
  });
  const [employees, setEmployees] = useState<Employee[]>(() => {
    return typeof window !== 'undefined' ? storageService.getEmployees() : [];
  });
  const [events, setEvents] = useState<WorkEvent[]>(() => {
    return typeof window !== 'undefined' ? storageService.getEvents() : [];
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    return typeof window !== 'undefined' ? storageService.getTransactions() : [];
  });

  const [companyName, setCompanyName] = useState<string>(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_company_name') || 'DrywallPro' : 'DrywallPro';
  });
  const [companyLogo, setCompanyLogo] = useState<string>(() => {
    return typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_company_logo') || '' : '';
  });

  // Local Folder States
  const [folderHandle, setFolderHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [folderName, setFolderName] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const isFolderSupported = isFileSystemSupported();

  // Helper to save all data to folder
  const saveToFolder = async (
    handle: FileSystemDirectoryHandle | null, 
    currBudgets = budgets, 
    currEmployees = employees, 
    currEvents = events, 
    currTransactions = transactions, 
    currName = companyName, 
    currLogo = companyLogo
  ) => {
    if (!handle) return;
    try {
      setIsSyncing(true);
      await saveAllToFolder(handle, {
        budgets: currBudgets,
        employees: currEmployees,
        events: currEvents,
        transactions: currTransactions,
        companyName: currName,
        companyLogo: currLogo
      });
    } catch (err) {
      console.error("Erro ao salvar dados na pasta:", err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Carregar pasta previamente configurada ao iniciar o app
  useEffect(() => {
    async function loadSavedFolder() {
      if (isFolderSupported) {
        try {
          const savedHandle = await getHandleFromIndexedDB();
          if (savedHandle) {
            const hasPermission = await verifyPermission(savedHandle, true);
            if (hasPermission) {
              setFolderHandle(savedHandle);
              setFolderName(savedHandle.name);
              
              // Carregar dados da pasta
              const folderData = await readAllFromFolder(savedHandle);
              if (folderData.budgets) setBudgets(folderData.budgets);
              if (folderData.employees) setEmployees(folderData.employees);
              if (folderData.events) setEvents(folderData.events);
              if (folderData.transactions) setTransactions(folderData.transactions);
              if (folderData.companyName) {
                setCompanyName(folderData.companyName);
                localStorage.setItem('gesso_manager_company_name', folderData.companyName);
              }
              if (folderData.companyLogo !== undefined) {
                setCompanyLogo(folderData.companyLogo || '');
                localStorage.setItem('gesso_manager_company_logo', folderData.companyLogo || '');
              }
            } else {
              await clearHandleFromIndexedDB();
            }
          }
        } catch (e) {
          console.error('Erro ao restaurar pasta de trabalho:', e);
        }
      }
    }
    loadSavedFolder();
  }, [isFolderSupported]);

  const selectFolder = async (): Promise<boolean> => {
    try {
      if (!isFolderSupported) {
        alert("Seu navegador não suporta acesso a pastas locais diretamente. Use a opção de Backup Manual.");
        return false;
      }

      const isIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (isIframe) {
        alert(
          "⚠️ Restrição do Navegador (Execução em Iframe):\n\n" +
          "O navegador bloqueia o seletor de pastas locais quando o sistema está sendo executado dentro de um iframe (janela incorporada).\n\n" +
          "Como resolver:\n" +
          "1. Abra a aplicação diretamente em uma aba do navegador (não dentro de um iframe).\n" +
          "2. Acesse as Configurações e selecione sua pasta local lá. Em aba própria, funcionará perfeitamente!\n\n" +
          "Se preferir, use a opção de 'Cópia de Segurança Manual' (Backup JSON) abaixo para exportar/importar seus dados."
        );
        return false;
      }
      
      const handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      const hasPermission = await verifyPermission(handle, true);
      
      if (hasPermission) {
        setFolderHandle(handle);
        setFolderName(handle.name);
        await saveHandleToIndexedDB(handle);
        
        try {
          const folderData = await readAllFromFolder(handle);
          const hasBudgets = folderData.budgets && folderData.budgets.length > 0;
          const hasEmployees = folderData.employees && folderData.employees.length > 0;
          
          if (hasBudgets || hasEmployees) {
            const confirmLoad = window.confirm(
              "Esta pasta já contém dados salvos do sistema.\n\n" +
              "Deseja CARREGAR os dados salvos nesta pasta no sistema?\n" +
              "(Selecione 'Cancelar' para SOBREESCREVER os dados da pasta com as informações atuais do sistema)"
            );
            
            if (confirmLoad) {
              if (folderData.budgets) setBudgets(folderData.budgets);
              if (folderData.employees) setEmployees(folderData.employees);
              if (folderData.events) setEvents(folderData.events);
              if (folderData.transactions) setTransactions(folderData.transactions);
              if (folderData.companyName) {
                setCompanyName(folderData.companyName);
                localStorage.setItem('gesso_manager_company_name', folderData.companyName);
              }
              if (folderData.companyLogo !== undefined) {
                setCompanyLogo(folderData.companyLogo || '');
                localStorage.setItem('gesso_manager_company_logo', folderData.companyLogo || '');
              }
              alert("Dados carregados com sucesso da pasta local!");
              return true;
            }
          }
        } catch (e) {
          console.log("Pasta vazia ou sem dados válidos, sincronizando dados atuais nela.");
        }
        
        await saveAllToFolder(handle, {
          budgets,
          employees,
          events,
          transactions,
          companyName,
          companyLogo
        });
        alert(`Pasta "${handle.name}" conectada e sincronizada com sucesso! Todos os dados serão salvos nela.`);
        return true;
      }
      return false;
    } catch (err: any) {
      console.error(err);
      const isIframeError = 
        err.name === 'SecurityError' || 
        err.message?.toLowerCase().includes('frame') || 
        err.message?.toLowerCase().includes('origin') ||
        err.message?.toLowerCase().includes('picker');

      if (isIframeError) {
        alert(
          "⚠️ Restrição do Navegador (Execução em Iframe):\n\n" +
          "O navegador bloqueia o seletor de pastas locais quando o sistema está sendo executado dentro de um iframe (janela incorporada).\n\n" +
          "Como resolver:\n" +
          "1. Abra a aplicação diretamente em uma aba do navegador (não dentro de um iframe).\n" +
          "2. Acesse as Configurações e selecione sua pasta local lá. Em aba própria, funcionará perfeitamente!\n\n" +
          "Se preferir, use a opção de 'Cópia de Segurança Manual' (Backup JSON) abaixo para exportar/importar seus dados."
        );
      } else if (err.name !== 'AbortError') {
        alert("Erro ao selecionar a pasta de trabalho: " + err.message);
      }
      return false;
    }
  };

  const disconnectFolder = async () => {
    setFolderHandle(null);
    setFolderName('');
    await clearHandleFromIndexedDB();
    alert("Pasta desconectada. Os dados continuarão sendo salvos no navegador (LocalStorage).");
  };

  const syncNow = async () => {
    if (!folderHandle) return;
    try {
      const hasPermission = await verifyPermission(folderHandle, true);
      if (hasPermission) {
        await saveToFolder(folderHandle);
        alert("Sincronização manual concluída com sucesso!");
      } else {
        alert("Permissão necessária para acessar a pasta.");
      }
    } catch (e: any) {
      alert("Erro ao sincronizar pasta: " + e.message);
    }
  };

  const exportBackupData = () => {
    const backupObj = {
      budgets,
      employees,
      events,
      transactions,
      companyName,
      companyLogo,
      exportedAt: new Date().toISOString()
    };
    
    const jsonStr = JSON.stringify(backupObj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", url);
    downloadAnchor.setAttribute("download", `gesso_manager_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    
    // Clean up
    setTimeout(() => {
      document.body.removeChild(downloadAnchor);
      URL.revokeObjectURL(url);
    }, 100);
  };

  const importBackupData = async (jsonData: any) => {
    try {
      if (!jsonData || typeof jsonData !== 'object') {
        throw new Error("Formato inválido.");
      }
      
      const { budgets: impBudgets, employees: impEmployees, events: impEvents, transactions: impTransactions, companyName: impName, companyLogo: impLogo } = jsonData;
      
      if (impBudgets) setBudgets(impBudgets);
      if (impEmployees) setEmployees(impEmployees);
      if (impEvents) setEvents(impEvents);
      if (impTransactions) setTransactions(impTransactions);
      if (impName) {
        setCompanyName(impName);
        localStorage.setItem('gesso_manager_company_name', impName);
      }
      if (impLogo !== undefined) {
        setCompanyLogo(impLogo || '');
        localStorage.setItem('gesso_manager_company_logo', impLogo || '');
      }
      
      if (folderHandle) {
        await saveAllToFolder(folderHandle, {
          budgets: impBudgets || budgets,
          employees: impEmployees || employees,
          events: impEvents || events,
          transactions: impTransactions || transactions,
          companyName: impName || companyName,
          companyLogo: impLogo || companyLogo
        });
      }
      
      alert("Cópia de segurança importada com sucesso!");
    } catch (e: any) {
      alert("Erro ao importar dados: " + e.message);
    }
  };

  const updateCompanyInfo = (name: string, logo: string) => {
    setCompanyName(name);
    setCompanyLogo(logo);
    localStorage.setItem('gesso_manager_company_name', name);
    localStorage.setItem('gesso_manager_company_logo', logo);
    if (folderHandle) {
      saveToFolder(folderHandle, budgets, employees, events, transactions, name, logo);
    }
  };

  // Sincronizar com LocalStorage e Pasta Local toda vez que o estado mudar
  useEffect(() => {
    storageService.saveBudgets(budgets);
    if (folderHandle) {
      saveToFolder(folderHandle, budgets, employees, events, transactions, companyName, companyLogo);
    }
  }, [budgets]);

  useEffect(() => {
    storageService.saveEmployees(employees);
    if (folderHandle) {
      saveToFolder(folderHandle, budgets, employees, events, transactions, companyName, companyLogo);
    }
  }, [employees]);

  useEffect(() => {
    storageService.saveEvents(events);
    if (folderHandle) {
      saveToFolder(folderHandle, budgets, employees, events, transactions, companyName, companyLogo);
    }
  }, [events]);

  useEffect(() => {
    storageService.saveTransactions(transactions);
    if (folderHandle) {
      saveToFolder(folderHandle, budgets, employees, events, transactions, companyName, companyLogo);
    }
  }, [transactions]);

  // --- MÓDULO DE ORÇAMENTOS ---
  const addBudget = (newBudgetData: Omit<Budget, 'id' | 'createdAt' | 'totalValue' | 'estimatedProfit'>) => {
    const services = newBudgetData.services || [];
    const area = services.reduce((sum, s) => sum + (s.area || 0), 0);
    const totalValue = services.reduce((sum, s) => sum + (s.totalValue || 0), 0);
    const materialCost = services.reduce((sum, s) => sum + (s.materialCost || 0), 0);
    const estimatedProfit = totalValue - materialCost;
    const valuePerSquareMeter = area > 0 ? totalValue / area : 0;
    const today = new Date().toISOString().split('T')[0];

    const newBudget: Budget = {
      ...newBudgetData,
      services,
      area,
      valuePerSquareMeter,
      totalValue,
      materialCost,
      estimatedProfit,
      id: `bud-${Date.now()}`,
      createdAt: today,
    };

    setBudgets((prev) => [newBudget, ...prev]);
  };

  const updateBudget = (id: string, updatedFields: Partial<Budget>) => {
    setBudgets((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const merged = { ...b, ...updatedFields };
        const services = merged.services || [];
        const area = services.reduce((sum, s) => sum + (s.area || 0), 0);
        const totalValue = services.reduce((sum, s) => sum + (s.totalValue || 0), 0);
        const materialCost = services.reduce((sum, s) => sum + (s.materialCost || 0), 0);
        const estimatedProfit = totalValue - materialCost;
        const valuePerSquareMeter = area > 0 ? totalValue / area : 0;

        return {
          ...merged,
          services,
          area,
          valuePerSquareMeter,
          totalValue,
          materialCost,
          estimatedProfit,
        };
      })
    );
  };

  const deleteBudget = (id: string) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    // Excluir também qualquer evento de agenda associado
    setEvents((prev) => prev.filter((e) => e.budgetId !== id));
  };

  const approveBudget = (id: string) => {
    updateBudget(id, { status: 'approved' });

    // Criar automaticamente um evento de agenda se ainda não houver um
    setBudgets((prevBudgets) => {
      const budget = prevBudgets.find((b) => b.id === id);
      if (budget) {
        setEvents((prevEvents) => {
          const exists = prevEvents.some((e) => e.budgetId === id);
          if (!exists) {
            const today = new Date().toISOString().split('T')[0];
            // Configura fim para 5 dias depois como padrão
            const end = new Date();
            end.setDate(end.getDate() + 5);
            const endDateStr = end.toISOString().split('T')[0];

            const autoEvent: WorkEvent = {
              id: `evt-${Date.now()}`,
              budgetId: id,
              title: `${budget.clientName} - ${budget.serviceDescription.substring(0, 30)}...`,
              startDate: today,
              endDate: endDateStr,
              employeeIds: [],
              status: 'planned',
            };
            return [...prevEvents, autoEvent];
          }
          return prevEvents;
        });
      }
      return prevBudgets;
    });
  };

  const rejectBudget = (id: string) => {
    updateBudget(id, { status: 'rejected' });
    // Cancelar/remover eventos associados
    setEvents((prev) => prev.map(e => e.budgetId === id ? { ...e, status: 'cancelled' } : e));
  };

  // --- MÓDULO DE FUNCIONÁRIOS ---
  const addEmployee = (newEmployeeData: Omit<Employee, 'id'>) => {
    const newEmployee: Employee = {
      ...newEmployeeData,
      id: `emp-${Date.now()}`,
    };
    setEmployees((prev) => [...prev, newEmployee]);
  };

  const updateEmployee = (id: string, updatedFields: Partial<Employee>) => {
    setEmployees((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...updatedFields } : e))
    );
  };

  const deleteEmployee = (id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
    // Remover o funcionário dos eventos agendados
    setEvents((prev) =>
      prev.map((evt) => ({
        ...evt,
        employeeIds: evt.employeeIds.filter((empId) => empId !== id),
      }))
    );
  };

  // --- MÓDULO DE AGENDA ---
  const addEvent = (newEventData: Omit<WorkEvent, 'id'>) => {
    const newEvent: WorkEvent = {
      ...newEventData,
      id: `evt-${Date.now()}`,
    };
    setEvents((prev) => [...prev, newEvent]);
  };

  const updateEvent = (id: string, updatedFields: Partial<WorkEvent>) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...updatedFields } : e))
    );
  };

  const deleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  // --- MÓDULO DE TRANSAÇÕES FINANCEIRAS ---
  const addTransaction = (newTxData: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = {
      ...newTxData,
      id: `tx-${Date.now()}`,
    };
    setTransactions((prev) => [newTx, ...prev]);
  };

  const deleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  };

  // --- CÁLCULO DE DIÁRIAS ACUMULADAS ---
  const getEmployeeHistory = (employeeId: string): EmployeeHistory => {
    const employee = employees.find((e) => e.id === employeeId);
    if (!employee) return { totalDays: 0, totalEarned: 0, works: [] };

    // Filtrar eventos que possuem o funcionário e não estão cancelados
    const activeEvents = events.filter(
      (evt) => evt.employeeIds.includes(employeeId) && evt.status !== 'cancelled'
    );

    const works = activeEvents.map((evt) => {
      const days = calculateDaysBetween(evt.startDate, evt.endDate);
      const earned = days * employee.dailyRate;
      return {
        eventId: evt.id,
        title: evt.title,
        startDate: evt.startDate,
        endDate: evt.endDate,
        status: evt.status,
        days,
        earned,
      };
    });

    const totalDays = works.reduce((sum, w) => sum + w.days, 0);
    const totalEarned = totalDays * employee.dailyRate;

    return {
      totalDays,
      totalEarned,
      works,
    };
  };

  // --- RESUMO FINANCEIRO DINÂMICO CONSOLIDADO ---
  const getFinancialSummary = (): FinancialSummary => {
    // 1. Receita: Orçamentos Aprovados + Transações de Entrada (Recebimento)
    const approvedBudgetsRevenue = budgets
      .filter((b) => b.status === 'approved')
      .reduce((sum, b) => sum + b.totalValue, 0);

    const transactionIncomes = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalRevenue = approvedBudgetsRevenue + transactionIncomes;

    // 2. Custo de Materiais: Custos salvos nos Orçamentos Aprovados + Transações de Categoria Material
    const budgetMaterialCosts = budgets
      .filter((b) => b.status === 'approved')
      .reduce((sum, b) => sum + b.materialCost, 0);

    const transactionMaterialCosts = transactions
      .filter((t) => t.type === 'expense' && t.category === 'Material')
      .reduce((sum, t) => sum + t.amount, 0);

    const materialCosts = budgetMaterialCosts + transactionMaterialCosts;

    // 3. Mão de Obra: Cálculo dinâmico com base nas diárias de funcionários escalados
    let laborCosts = 0;
    events.forEach((evt) => {
      if (evt.status === 'cancelled') return;

      // Só conta despesa para obras de orçamentos aprovados
      const linkedBudget = budgets.find((b) => b.id === evt.budgetId);
      if (linkedBudget && linkedBudget.status === 'approved') {
        const days = calculateDaysBetween(evt.startDate, evt.endDate);
        evt.employeeIds.forEach((empId) => {
          const emp = employees.find((e) => e.id === empId);
          if (emp) {
            laborCosts += emp.dailyRate * days;
          }
        });
      }
    });

    // 4. Outras despesas: Transações do tipo Despesa que NÃO são Material (pra evitar somar duas vezes se o usuário lançar manual)
    const otherExpenses = transactions
      .filter((t) => t.type === 'expense' && t.category !== 'Material')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = materialCosts + laborCosts + otherExpenses;
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    return {
      totalRevenue,
      materialCosts,
      laborCosts,
      otherExpenses,
      totalExpenses,
      netProfit,
      profitMargin,
    };
  };

  const financialSummary = getFinancialSummary();

  return (
    <AppContext.Provider
      value={{
        budgets,
        employees,
        events,
        transactions,
        companyName,
        companyLogo,
        updateCompanyInfo,
        addBudget,
        updateBudget,
        deleteBudget,
        approveBudget,
        rejectBudget,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        addEvent,
        updateEvent,
        deleteEvent,
        addTransaction,
        deleteTransaction,
        getEmployeeHistory,
        financialSummary,
        folderHandle,
        folderName,
        isFolderSupported,
        isSyncing,
        selectFolder,
        disconnectFolder,
        syncNow,
        exportBackupData,
        importBackupData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp deve ser usado dentro de um AppProvider');
  }
  return context;
};
