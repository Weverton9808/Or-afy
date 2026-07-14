/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BudgetService {
  id: string;
  description: string;
  unit?: 'm²' | 'ml'; // Opcional para retrocompatibilidade
  area: number; // m² ou ml
  valuePerSquareMeter: number;
  totalValue: number; // area * valuePerSquareMeter
  materialCost: number;
}

export interface Budget {
  id: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  services?: BudgetService[]; // Opcional para retrocompatibilidade
  serviceDescription: string;
  area: number; // m² (Soma de todos os serviços)
  valuePerSquareMeter: number; // Valor médio ponderado ou padrão
  totalValue: number; // Soma de todos os serviços
  materialCost: number; // Soma de todos os materiais
  estimatedProfit: number; // totalValue - materialCost
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  role: 'gesseiro' | 'ajudante';
  dailyRate: number; // Valor da diária
  phone: string;
  active: boolean;
}

export interface WorkEvent {
  id: string;
  budgetId: string; // Referência ao Orçamento/Obra aprovada
  title: string; // Nome da obra/serviço
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  employeeIds: string[]; // IDs dos funcionários alocados
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
}

export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  category: 'Recebimento Obra' | 'Material' | 'Mão de Obra' | 'Combustível' | 'Ferramentas' | 'Outros';
  amount: number;
  date: string; // YYYY-MM-DD
  description: string;
  referenceId?: string; // ID opcional do orçamento ou funcionário associado
}
