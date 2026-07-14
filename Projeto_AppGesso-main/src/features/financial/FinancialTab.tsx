/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { calculateDaysBetween } from '../../services/storage';
import { 
  Plus, 
  Trash2, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight, 
  Briefcase, 
  Layers, 
  PiggyBank
} from 'lucide-react';
import { Transaction } from '../../types';
import { formatCurrency, formatDateToBRL } from '../../utils/format';

interface CombinedLedgerItem {
  id: string;
  source: 'auto' | 'manual';
  type: 'income' | 'expense';
  category: string;
  amount: number;
  date: string;
  description: string;
}

interface LedgerItemProps {
  item: CombinedLedgerItem;
  onDeleteClick: (item: CombinedLedgerItem) => void;
}

// Componente Memoizado para as linhas do livro caixa
const LedgerItem: React.FC<LedgerItemProps> = React.memo(({ item, onDeleteClick }) => {
  return (
    <div 
      className={`p-4 flex items-center justify-between gap-4 transition-colors hover:bg-zinc-900/40 ${
        item.source === 'auto' ? 'bg-zinc-900/10' : ''
      }`}
    >
      <div className="flex items-start gap-3 min-w-0 text-left">
        {/* Icone do tipo */}
        <div 
          className={`rounded-xl p-2 flex-shrink-0 mt-0.5 ${
            item.type === 'income' 
              ? 'bg-emerald-500/10 text-emerald-400' 
              : 'bg-red-500/10 text-red-400'
          }`}
        >
          {item.type === 'income' ? (
            <ArrowUpRight className="h-4 w-4" />
          ) : (
            <ArrowDownRight className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-sm truncate">{item.description}</span>
            {item.source === 'auto' && (
              <span className="inline-block rounded-full bg-zinc-800 border border-[#333333]/60 px-2 py-0.5 text-[8px] font-black uppercase text-zinc-400 tracking-wider">
                AUTO
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
            <span className="font-semibold text-zinc-400 uppercase tracking-widest">{item.category}</span>
            <span>•</span>
            <span>{formatDateToBRL(item.date)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span 
          className={`text-sm font-extrabold font-mono ${
            item.type === 'income' ? 'text-neon' : 'text-red-400'
          }`}
        >
          {item.type === 'income' ? '+' : '-'} {formatCurrency(item.amount)}
        </span>

        {/* Botão de excluir somente para transações manuais - Touch Target de 48px */}
        {item.source === 'manual' ? (
          <button
            type="button"
            onClick={() => onDeleteClick(item)}
            className="rounded-lg min-h-[48px] min-w-[48px] flex items-center justify-center text-zinc-600 hover:text-red-400 hover:bg-zinc-800 transition-colors focus:outline-none cursor-pointer"
            title="Excluir Lançamento"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : (
          <div className="w-12 h-12" /> /* Spacer to align with manual entries */
        )}
      </div>
    </div>
  );
});

LedgerItem.displayName = 'LedgerItem';

export const FinancialTab: React.FC = () => {
  const { 
    transactions, 
    budgets, 
    events, 
    employees, 
    financialSummary, 
    addTransaction, 
    deleteTransaction 
  } = useApp();

  // State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<CombinedLedgerItem | null>(null);
  
  // Form Fields
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState<Transaction['category']>('Combustível');
  const [amount, setAmount] = useState<number | ''>('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');

  // Submit Transaction
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !description) {
      alert('Por favor, preencha o valor e a descrição.');
      return;
    }

    addTransaction({
      type,
      category,
      amount: Number(amount),
      date,
      description,
    });
    setIsModalOpen(false);

    // Reset Form
    setType('expense');
    setCategory('Combustível');
    setAmount('');
    setDescription('');
  };

  const handleOpenAdd = useCallback(() => {
    setType('expense');
    setCategory('Combustível');
    setIsModalOpen(true);
  }, []);

  const handleSetTypeExpense = useCallback(() => {
    setType('expense');
    setCategory('Combustível');
  }, []);

  const handleSetTypeIncome = useCallback(() => {
    setType('income');
    setCategory('Recebimento Obra');
  }, []);

  const handleOpenDelete = useCallback((item: CombinedLedgerItem) => {
    setTransactionToDelete(item);
  }, []);

  // Compile combined ledger of manual transactions + automatic entries (Memoizado para alta performance)
  const ledgerList = useMemo((): CombinedLedgerItem[] => {
    const ledger: CombinedLedgerItem[] = [];

    // 1. Add custom/manual transactions
    transactions.forEach((t) => {
      ledger.push({
        id: t.id,
        source: 'manual',
        type: t.type,
        category: t.category,
        amount: t.amount,
        date: t.date,
        description: t.description,
      });
    });

    // 2. Add automatic incomes and material costs from Approved Budgets
    budgets.forEach((b) => {
      if (b.status === 'approved') {
        // Recebimento Obra
        ledger.push({
          id: `auto-inc-${b.id}`,
          source: 'auto',
          type: 'income',
          category: 'Recebimento Obra',
          amount: b.totalValue,
          date: b.createdAt,
          description: `Valor total do orçamento - Cliente: ${b.clientName}`,
        });

        // Custo Material
        ledger.push({
          id: `auto-mat-${b.id}`,
          source: 'auto',
          type: 'expense',
          category: 'Material',
          amount: b.materialCost,
          date: b.createdAt,
          description: `Custo estimado de materiais - Obra: ${b.clientName}`,
        });
      }
    });

    // 3. Add automatic labor expenses from active/completed schedule events
    events.forEach((evt) => {
      if (evt.status === 'cancelled') return;

      const linkedBudget = budgets.find((b) => b.id === evt.budgetId);
      if (linkedBudget && linkedBudget.status === 'approved') {
        const days = calculateDaysBetween(evt.startDate, evt.endDate);
        
        let eventLaborCost = 0;
        const workerNames: string[] = [];
        
        evt.employeeIds.forEach((empId) => {
          const emp = employees.find((e) => e.id === empId);
          if (emp) {
            eventLaborCost += emp.dailyRate * days;
            workerNames.push(emp.name);
          }
        });

        if (eventLaborCost > 0) {
          ledger.push({
            id: `auto-lab-${evt.id}`,
            source: 'auto',
            type: 'expense',
            category: 'Mão de Obra',
            amount: eventLaborCost,
            date: evt.startDate,
            description: `Diárias da equipe (${workerNames.join(', ')}) - ${evt.title}`,
          });
        }
      }
    });

    // Sort by date descending
    return ledger.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, budgets, events, employees]);

  // Color indicators for profit margin
  const getMarginColor = (margin: number) => {
    if (margin >= 45) return 'text-neon';
    if (margin >= 25) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-left">
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <DollarSign className="h-6 w-6 text-neon" />
            Painel Financeiro & Lucro Real
          </h2>
          <p className="text-sm text-zinc-400">
            Acompanhe o faturamento, custos de drywall/gesso, despesas de mão de obra de sua equipe e margem líquida.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-neon px-5 py-3 text-sm font-semibold text-[#121212] transition-all hover:opacity-90 neon-glow focus:outline-none cursor-pointer"
        >
          <Plus className="h-5 w-5" />
          Registrar Despesa / Entrada
        </button>
      </div>

      {/* Bento Grid de KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-left">
        {/* Receita Bruta */}
        <Card hoverEffect={false} className="border-l-4 border-emerald-500 bg-[#15251a]/20">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Faturamento Total</span>
              <span className="rounded bg-emerald-500/10 p-1.5 text-emerald-400">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <div>
              <h3 className="text-xl font-black text-white font-mono">
                {formatCurrency(financialSummary.totalRevenue)}
              </h3>
              <p className="text-[10px] text-zinc-400 mt-1">
                Inclui obras aprovadas e entradas manuais.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Despesas de Materiais */}
        <Card hoverEffect={false} className="border-l-4 border-red-500 bg-[#251515]/15">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Custo de Materiais</span>
              <span className="rounded bg-red-500/10 p-1.5 text-red-400">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <div>
              <h3 className="text-xl font-black text-white font-mono">
                {formatCurrency(financialSummary.materialCosts)}
              </h3>
              <p className="text-[10px] text-zinc-400 mt-1">
                Custo de placas, perfis, gesso e ferragens.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Despesas de Mão de Obra */}
        <Card hoverEffect={false} className="border-l-4 border-amber-500 bg-[#252015]/15">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Custo de Mão de Obra</span>
              <span className="rounded bg-amber-500/10 p-1.5 text-amber-400">
                <Plus className="h-4 w-4" />
              </span>
            </div>
            <div>
              <h3 className="text-xl font-black text-white font-mono">
                {formatCurrency(financialSummary.laborCosts)}
              </h3>
              <p className="text-[10px] text-zinc-400 mt-1">
                Total a pagar de diárias escaladas na agenda.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Lucro Líquido Real */}
        <Card hoverEffect={false} className="border-l-4 border-neon bg-zinc-900/40">
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Lucro Líquido Real</span>
              <span className="rounded bg-neon/10 p-1.5 text-neon">
                <PiggyBank className="h-4 w-4" />
              </span>
            </div>
            <div>
              <h3 className="text-xl font-black text-neon font-mono">
                {formatCurrency(financialSummary.netProfit)}
              </h3>
              <div className="text-[10px] text-zinc-400 mt-1 flex justify-between items-center">
                <span>Margem líquida consolidada:</span>
                <strong className={`font-mono ${getMarginColor(financialSummary.profitMargin)}`}>
                  {financialSummary.profitMargin.toFixed(1)}%
                </strong>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Visual stacked bar chart of expenses vs net profit */}
      <Card hoverEffect={false}>
        <CardHeader className="text-left">
          <CardTitle className="text-sm uppercase tracking-wider text-zinc-400 font-sans">
            Distribuição e Saúde do Faturamento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {financialSummary.totalRevenue > 0 ? (
            <div>
              {/* Stacked bar */}
              <div className="flex h-6 w-full rounded-lg overflow-hidden bg-zinc-900 border border-[#333333]">
                <div 
                  style={{ width: `${(financialSummary.materialCosts / financialSummary.totalRevenue) * 100}%` }}
                  className="bg-red-500 h-full transition-all"
                  title={`Materiais: ${((financialSummary.materialCosts / financialSummary.totalRevenue) * 100).toFixed(0)}%`}
                />
                <div 
                  style={{ width: `${(financialSummary.laborCosts / financialSummary.totalRevenue) * 100}%` }}
                  className="bg-amber-500 h-full transition-all"
                  title={`Mão de Obra: ${((financialSummary.laborCosts / financialSummary.totalRevenue) * 100).toFixed(0)}%`}
                />
                <div 
                  style={{ width: `${(financialSummary.otherExpenses / financialSummary.totalRevenue) * 100}%` }}
                  className="bg-purple-500 h-full transition-all"
                  title={`Outras Despesas: ${((financialSummary.otherExpenses / financialSummary.totalRevenue) * 100).toFixed(0)}%`}
                />
                {financialSummary.netProfit > 0 && (
                  <div 
                    style={{ width: `${(financialSummary.netProfit / financialSummary.totalRevenue) * 100}%` }}
                    className="bg-neon h-full transition-all"
                    title={`Lucro Líquido: ${((financialSummary.netProfit / financialSummary.totalRevenue) * 100).toFixed(0)}%`}
                  />
                )}
              </div>

              {/* Legends */}
              <div className="grid grid-cols-2 gap-y-2 gap-x-4 sm:flex sm:flex-wrap sm:gap-x-8 mt-4 text-xs font-medium text-left">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-red-500" />
                  <span className="text-zinc-400">Materiais:</span>
                  <span className="text-white font-mono">
                    {((financialSummary.materialCosts / financialSummary.totalRevenue) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-amber-500" />
                  <span className="text-zinc-400">Mão de Obra:</span>
                  <span className="text-white font-mono">
                    {((financialSummary.laborCosts / financialSummary.totalRevenue) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-purple-500" />
                  <span className="text-zinc-400">Outros Custos:</span>
                  <span className="text-white font-mono">
                    {((financialSummary.otherExpenses / financialSummary.totalRevenue) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-neon" />
                  <span className="text-zinc-400">Lucro Líquido Real:</span>
                  <span className="text-neon font-mono">
                    {financialSummary.profitMargin.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 italic text-left">Preencha e aprove orçamentos para visualizar o gráfico de distribuição.</p>
          )}
        </CardContent>
      </Card>

      {/* Livro Caixa (Ledger / Extrato de Caixa completo) */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2 pt-2 text-left">
          <Layers className="h-5 w-5 text-zinc-500" />
          Extrato Completo do Caixa (Livro-Caixa)
        </h3>

        <div className="overflow-hidden rounded-xl border border-[#333333] bg-[#1a1a1a]/40">
          <div className="max-h-96 overflow-y-auto divide-y divide-[#333333]/60">
            {ledgerList.length > 0 ? (
              ledgerList.map((item) => (
                <LedgerItem 
                  key={item.id} 
                  item={item} 
                  onDeleteClick={handleOpenDelete} 
                />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center bg-[#1e1e1e] text-zinc-500 rounded-xl">
                <Briefcase className="h-10 w-10 text-zinc-700 mb-2" />
                <p className="text-sm font-medium">Nenhum lançamento no extrato.</p>
                <p className="text-xs text-zinc-600 mt-1">
                  Lance despesas manuais ou aprove orçamentos para povoar o fluxo de caixa.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal para Adicionar Transação Manual */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Registrar Movimentação Financeira"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={handleSetTypeExpense}
              className={`rounded-lg py-3 border text-sm font-bold flex items-center justify-center gap-1.5 transition-all min-h-[48px] focus:outline-none cursor-pointer`}
            >
              <ArrowDownRight className="h-4 w-4" />
              Despesa (Saída)
            </button>
            <button
              type="button"
              onClick={handleSetTypeIncome}
              className={`rounded-lg py-3 border text-sm font-bold flex items-center justify-center gap-1.5 transition-all min-h-[48px] focus:outline-none cursor-pointer`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Entrada / Receita
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Categoria *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Transaction['category'])}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-neon focus:outline-none"
              >
                {type === 'expense' ? (
                  <>
                    <option value="Combustível">Combustível / Entrega</option>
                    <option value="Material">Material de Drywall/Gesso</option>
                    <option value="Ferramentas">Ferramentas / Manutenção</option>
                    <option value="Outros">Outras Despesas</option>
                  </>
                ) : (
                  <>
                    <option value="Recebimento Obra">Recebimento Obra</option>
                    <option value="Outros">Outras Entradas / Serviços</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Valor do Lançamento (R$) *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                placeholder="Ex: 150.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Data da Operação *
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-neon focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Descrição / Justificativa *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Compra de 5 pacotes de fita de junta e massa rápida"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-[#333333] pt-4 mt-6">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg bg-[#121212] border border-[#333333] px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white min-h-[48px] flex items-center"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-neon px-5 py-2.5 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-colors min-h-[48px] flex items-center"
            >
              Confirmar Lançamento
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal de Confirmação de Exclusão de Transação */}
      <AnimatePresence>
        {transactionToDelete && (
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
              className="w-full max-w-md rounded-xl border border-red-500/20 bg-zinc-950 p-6 shadow-2xl text-left"
            >
              <div className="flex items-center gap-3 text-red-400 pb-3 border-b border-[#333333]/40">
                <Trash2 className="h-5 w-5" />
                <h3 className="text-sm font-bold uppercase tracking-wider">Confirmar Exclusão</h3>
              </div>
              
              <div className="py-4">
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Tem certeza que deseja excluir este lançamento manual permanentemente?
                  <span className="block text-[11px] text-zinc-400 mt-2 bg-zinc-900/60 p-2 border border-zinc-800/40 rounded">
                    <strong>{transactionToDelete.description}</strong><br/>
                    Valor: {formatCurrency(transactionToDelete.amount)}<br/>
                    Data: {formatDateToBRL(transactionToDelete.date)}
                  </span>
                  <span className="text-red-400 block mt-2">Esta ação não pode ser desfeita e impactará o resumo financeiro.</span>
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#333333]/40">
                <button
                  type="button"
                  onClick={() => setTransactionToDelete(null)}
                  className="rounded-lg border border-[#333333] bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors focus:outline-none min-h-[48px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteTransaction(transactionToDelete.id);
                    setTransactionToDelete(null);
                  }}
                  className="rounded-lg bg-red-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-500 transition-colors focus:outline-none min-h-[48px]"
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
