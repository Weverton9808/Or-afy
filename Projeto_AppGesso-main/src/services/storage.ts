/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Budget, Employee, WorkEvent, Transaction } from '../types';

const KEYS = {
  BUDGETS: 'gesso_manager_budgets',
  EMPLOYEES: 'gesso_manager_employees',
  EVENTS: 'gesso_manager_events',
  TRANSACTIONS: 'gesso_manager_transactions',
};

// Dados de simulação iniciais (Mock)
const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'emp-1',
    name: 'Claudio Silva',
    role: 'gesseiro',
    dailyRate: 220,
    phone: '(11) 98888-1111',
    active: true,
  },
  {
    id: 'emp-2',
    name: 'Roberto Santos',
    role: 'gesseiro',
    dailyRate: 200,
    phone: '(11) 97777-2222',
    active: true,
  },
  {
    id: 'emp-3',
    name: 'Marcos Oliveira',
    role: 'ajudante',
    dailyRate: 130,
    phone: '(11) 96666-3333',
    active: true,
  },
  {
    id: 'emp-4',
    name: 'Lucas Souza',
    role: 'ajudante',
    dailyRate: 120,
    phone: '(11) 95555-4444',
    active: true,
  },
];

const INITIAL_BUDGETS: Budget[] = [
  {
    id: 'bud-1',
    clientName: 'Ana Beatriz Rezende',
    clientPhone: '(11) 98765-4321',
    clientAddress: 'Av. Paulista, 1200 - Bela Vista, São Paulo/SP',
    serviceDescription: 'Forro de gesso acartonado aramado com sanca aberta iluminada na sala, e drywall nos quartos.',
    area: 65,
    valuePerSquareMeter: 110,
    totalValue: 7150,
    materialCost: 2450,
    estimatedProfit: 4700,
    status: 'approved',
    createdAt: '2026-07-01',
  },
  {
    id: 'bud-2',
    clientName: 'Carlos Eduardo Costa (TechSolutions)',
    clientPhone: '(11) 99123-4567',
    clientAddress: 'Rua Funchal, 418 - Vila Olímpia, São Paulo/SP',
    serviceDescription: 'Paredes divisórias de Drywall acústico com lã de vidro para divisão de salas de reuniões.',
    area: 120,
    valuePerSquareMeter: 140,
    totalValue: 16800,
    materialCost: 6200,
    estimatedProfit: 10600,
    status: 'approved',
    createdAt: '2026-07-05',
  },
  {
    id: 'bud-3',
    clientName: 'Mariana Alvarenga',
    clientPhone: '(11) 97777-8888',
    clientAddress: 'Condomínio Quinta da Baroneza, Gleba B - Atibaia/SP',
    serviceDescription: 'Gesso liso decorativo em tetos e molduras clássicas de acabamento.',
    area: 40,
    valuePerSquareMeter: 160,
    totalValue: 6400,
    materialCost: 1950,
    estimatedProfit: 4450,
    status: 'pending',
    createdAt: '2026-07-10',
  },
  {
    id: 'bud-4',
    clientName: 'Julio Cesar Mendes',
    clientPhone: '(11) 96543-2109',
    clientAddress: 'Rua Augusta, 2400 - Cerqueira César, São Paulo/SP',
    serviceDescription: 'Reboco de gesso liso aplicado direto na laje e paredes de alvenaria.',
    area: 85,
    valuePerSquareMeter: 45,
    totalValue: 3825,
    materialCost: 1100,
    estimatedProfit: 2725,
    status: 'rejected',
    createdAt: '2026-06-25',
  },
];

const INITIAL_EVENTS: WorkEvent[] = [
  {
    id: 'evt-1',
    budgetId: 'bud-1',
    title: 'Ana Beatriz - Forro e Sanca',
    startDate: '2026-07-06',
    endDate: '2026-07-10',
    employeeIds: ['emp-1', 'emp-3'], // Claudio + Marcos
    status: 'completed',
  },
  {
    id: 'evt-2',
    budgetId: 'bud-2',
    title: 'TechSolutions - Divisórias Acústicas',
    startDate: '2026-07-13',
    endDate: '2026-07-18',
    employeeIds: ['emp-2', 'emp-4'], // Roberto + Lucas
    status: 'in_progress',
  },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    type: 'expense',
    category: 'Ferramentas',
    amount: 320,
    date: '2026-07-01',
    description: 'Pistola de Fincar Pinos Walsywa e suporte de proteção',
  },
  {
    id: 'tx-2',
    type: 'expense',
    category: 'Combustível',
    amount: 180,
    date: '2026-07-05',
    description: 'Abastecimento Fiorino de entregas - Placa GSS-2026',
  },
  {
    id: 'tx-3',
    type: 'expense',
    category: 'Outros',
    amount: 95,
    date: '2026-07-07',
    description: 'Almoço da equipe - Entrega do Apt 402',
  },
];

// Métodos de Persistência Seguros para Ambiente Mobile / Desktop
const safeGetItem = (key: string): string | null => {
  try {
    return typeof window !== 'undefined' ? localStorage.getItem(key) : null;
  } catch (e) {
    console.error(`Erro ao ler do localStorage para a chave "${key}":`, e);
    return null;
  }
};

const safeSetItem = (key: string, value: string): boolean => {
  try {
    if (typeof window === 'undefined') return false;
    localStorage.setItem(key, value);
    return true;
  } catch (error: any) {
    console.error(`Erro de escrita no localStorage para a chave "${key}":`, error);
    
    // Identificar se é erro de armazenamento cheio (Quota Exceeded)
    const isQuotaError = error instanceof DOMException && (
      error.name === 'QuotaExceededError' ||
      error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      error.code === 22 ||
      error.code === 1014
    );

    if (isQuotaError) {
      alert(
        "⚠️ Armazenamento de Dados Cheio!\n\n" +
        "O sistema não conseguiu salvar as informações permanentemente porque o espaço de armazenamento do seu navegador ou celular está cheio.\n\n" +
        "Recomendamos liberar espaço no aparelho ou usar a opção de 'Fazer Backup Completo' na aba Configurações para não perder suas alterações."
      );
    }
    return false;
  }
};

export const storageService = {
  getBudgets: (): Budget[] => {
    const data = safeGetItem(KEYS.BUDGETS);
    let budgets: Budget[] = [];
    if (!data) {
      safeSetItem(KEYS.BUDGETS, JSON.stringify(INITIAL_BUDGETS));
      budgets = INITIAL_BUDGETS;
    } else {
      try {
        budgets = JSON.parse(data);
      } catch (e) {
        budgets = INITIAL_BUDGETS;
      }
    }
    
    // Migração de orçamentos antigos para garantir que todos tenham a lista de serviços
    return budgets.map((b) => {
      let migratedServices = b.services;
      if (!migratedServices || migratedServices.length === 0) {
        migratedServices = [
          {
            id: `srv-${b.id}-1`,
            description: b.serviceDescription || 'Serviço Geral',
            unit: 'm²',
            area: b.area || 0,
            valuePerSquareMeter: b.valuePerSquareMeter || 0,
            totalValue: b.totalValue || ((b.area || 0) * (b.valuePerSquareMeter || 0)),
            materialCost: b.materialCost || 0,
          },
        ];
      } else {
        migratedServices = migratedServices.map((s) => ({
          ...s,
          unit: s.unit || 'm²',
        }));
      }
      return {
        ...b,
        services: migratedServices,
      };
    });
  },

  saveBudgets: (budgets: Budget[]): void => {
    safeSetItem(KEYS.BUDGETS, JSON.stringify(budgets));
  },

  getEmployees: (): Employee[] => {
    const data = safeGetItem(KEYS.EMPLOYEES);
    if (!data) {
      safeSetItem(KEYS.EMPLOYEES, JSON.stringify(INITIAL_EMPLOYEES));
      return INITIAL_EMPLOYEES;
    }
    try {
      return JSON.parse(data);
    } catch (e) {
      return INITIAL_EMPLOYEES;
    }
  },

  saveEmployees: (employees: Employee[]): void => {
    safeSetItem(KEYS.EMPLOYEES, JSON.stringify(employees));
  },

  getEvents: (): WorkEvent[] => {
    const data = safeGetItem(KEYS.EVENTS);
    if (!data) {
      safeSetItem(KEYS.EVENTS, JSON.stringify(INITIAL_EVENTS));
      return INITIAL_EVENTS;
    }
    try {
      return JSON.parse(data);
    } catch (e) {
      return INITIAL_EVENTS;
    }
  },

  saveEvents: (events: WorkEvent[]): void => {
    safeSetItem(KEYS.EVENTS, JSON.stringify(events));
  },

  getTransactions: (): Transaction[] => {
    const data = safeGetItem(KEYS.TRANSACTIONS);
    if (!data) {
      safeSetItem(KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      return INITIAL_TRANSACTIONS;
    }
    try {
      return JSON.parse(data);
    } catch (e) {
      return INITIAL_TRANSACTIONS;
    }
  },

  saveTransactions: (transactions: Transaction[]): void => {
    safeSetItem(KEYS.TRANSACTIONS, JSON.stringify(transactions));
  },
};

// Função utilitária para calcular a duração exata do trabalho em dias (contando início e fim inclusivos)
export function calculateDaysBetween(start: string, end: string): number {
  if (!start || !end) return 1;
  const startDate = new Date(start + 'T00:00:00');
  const endDate = new Date(end + 'T00:00:00');
  const diffTime = endDate.getTime() - startDate.getTime();
  if (isNaN(diffTime)) return 1;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? diffDays : 1;
}
