/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Card } from '../../components/ui/Card';
import { 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  MessageSquare, 
  Copy, 
  MapPin, 
  Phone,
  FileDown
} from 'lucide-react';
import { Budget } from '../../types';
import { formatCurrency } from '../../utils/format';

interface BudgetCardProps {
  budget: Budget;
  copiedId: string | null;
  approveBudget: (id: string) => void;
  rejectBudget: (id: string) => void;
  onSendWhatsApp: (budget: Budget) => void;
  onDownloadPDF: (budget: Budget) => void;
  onCopyToClipboard: (budget: Budget) => void;
  onOpenEdit: (budget: Budget) => void;
  onConfirmDelete: (id: string) => void;
}

// Card de Orçamento Memoizado para evitar desperdício de renderização em cliques/buscas
export const BudgetCard: React.FC<BudgetCardProps> = React.memo(({
  budget,
  copiedId,
  approveBudget,
  rejectBudget,
  onSendWhatsApp,
  onDownloadPDF,
  onCopyToClipboard,
  onOpenEdit,
  onConfirmDelete
}) => {
  const hasM2 = budget.services?.some(s => s.unit !== 'ml') || !budget.services;
  const hasMl = budget.services?.some(s => s.unit === 'ml');
  const areaM2 = budget.services?.filter(s => s.unit !== 'ml').reduce((sum, s) => sum + s.area, 0) ?? budget.area;
  const lengthMl = budget.services?.filter(s => s.unit === 'ml').reduce((sum, s) => sum + s.area, 0) ?? 0;

  let totalMeasureText = '';
  if (hasM2 && areaM2 > 0) totalMeasureText += `${areaM2} m²`;
  if (hasM2 && areaM2 > 0 && hasMl && lengthMl > 0) totalMeasureText += ' + ';
  if (hasMl && lengthMl > 0) totalMeasureText += `${lengthMl} ml`;
  if (!totalMeasureText) totalMeasureText = `${budget.area} m²`;

  const profitPercentage = budget.totalValue > 0 
    ? Math.round((budget.estimatedProfit / budget.totalValue) * 100) 
    : 0;

  return (
    <Card className="relative overflow-hidden border-t-2 border-[#333333] h-full flex flex-col justify-between">
      {/* Badge de status superior */}
      <div 
        className={`absolute top-0 left-0 h-1.5 w-full ${
          budget.status === 'approved' 
            ? 'bg-neon' 
            : budget.status === 'rejected' 
            ? 'bg-red-500' 
            : 'bg-amber-500'
        }`}
      />

      <div className="mt-2 space-y-4 text-left">
        {/* Nome e Status */}
        <div className="flex items-start justify-between">
          <div>
            <h4 className="text-lg font-bold text-white tracking-tight">{budget.clientName}</h4>
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold block mt-0.5">
              Criado em {budget.createdAt}
            </span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
              budget.status === 'approved'
                ? 'bg-neon/10 text-neon'
                : budget.status === 'rejected'
                ? 'bg-red-500/10 text-red-400'
                : 'bg-amber-500/10 text-amber-400'
            }`}
          >
            {budget.status === 'approved' && 'Aprovado'}
            {budget.status === 'rejected' && 'Recusado'}
            {budget.status === 'pending' && 'Pendente'}
          </span>
        </div>

        {/* Descrição e Info */}
        {budget.services && budget.services.length > 0 ? (
          <div className="space-y-1 bg-zinc-950/50 border border-[#333333]/60 p-2.5 rounded-lg">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold block mb-1">
              Serviços inclusos ({budget.services.length}):
            </span>
            <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1">
              {budget.services.map((s, idx) => (
                <div key={s.id || idx} className="text-xs text-zinc-300 flex justify-between items-start gap-2">
                  <span className="font-medium flex items-center gap-1.5 truncate">
                    <span className="h-1.5 w-1.5 rounded-full bg-neon flex-shrink-0" />
                    {s.description}
                  </span>
                  <span className="font-mono text-zinc-400 text-[11px] flex-shrink-0">
                    {s.area} {s.unit || 'm²'} × {formatCurrency(s.valuePerSquareMeter)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-zinc-300 text-sm line-clamp-2">{budget.serviceDescription}</p>
        )}

        {/* Local e Telefone */}
        <div className="space-y-1.5 text-xs text-zinc-400 border-t border-zinc-800/50 pt-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-neon flex-shrink-0" />
            <span className="truncate">{budget.clientAddress}</span>
          </div>
          {budget.clientPhone && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-neon flex-shrink-0" />
              <span>{budget.clientPhone}</span>
            </div>
          )}
        </div>

        {/* Detalhes de Precificação */}
        <div className="grid grid-cols-3 gap-2 bg-zinc-900/40 p-3 rounded-lg text-center border border-zinc-800/40">
          <div>
            <span className="text-[10px] text-zinc-500 uppercase font-semibold">Medida Total</span>
            <p className="text-[11px] font-bold text-zinc-200 mt-0.5 truncate" title={totalMeasureText}>
              {totalMeasureText}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 uppercase font-semibold">R$/un Médio</span>
            <p className="text-xs font-bold text-zinc-200 mt-0.5 truncate">
              {formatCurrency(budget.valuePerSquareMeter)}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 uppercase font-semibold">Custo Mat.</span>
            <p className="text-xs font-bold text-red-400 mt-0.5 truncate">
              {formatCurrency(budget.materialCost)}
            </p>
          </div>
        </div>

        {/* Totais do Orçamento */}
        <div className="flex items-center justify-between border-t border-[#333333]/60 pt-3">
          <div>
            <span className="text-xs text-zinc-500 block uppercase font-medium">Margem Estimada</span>
            <span className="text-sm font-bold text-neon">
              {formatCurrency(budget.estimatedProfit)} ({profitPercentage}%)
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs text-zinc-500 block uppercase font-medium">Total do Serviço</span>
            <span className="text-lg font-extrabold text-white">
              {formatCurrency(budget.totalValue)}
            </span>
          </div>
        </div>
      </div>

      {/* Ações com Touch Targets aprimorados (Tamanho mínimo de 48px para facilitar no celular) */}
      <div className="flex items-center justify-between gap-2 border-t border-[#333333]/60 pt-4 mt-4">
        {/* Botões de Aprovar / Reprovado para Pendentes */}
        <div className="flex gap-2">
          {budget.status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => approveBudget(budget.id)}
                className="flex h-12 items-center justify-center gap-1.5 rounded-lg bg-neon px-4 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-all cursor-pointer focus:outline-none"
                title="Aprovar e Enviar para Agenda"
              >
                <Check className="h-4 w-4" />
                Aprovar
              </button>
              <button
                type="button"
                onClick={() => rejectBudget(budget.id)}
                className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-[#333333] text-red-400 hover:bg-[#2a2a2a] hover:text-red-300 transition-colors cursor-pointer focus:outline-none"
                title="Recusar Orçamento"
              >
                <X className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Botões de Contato / Edição / Exclusão */}
        <div className="flex items-center gap-1.5 ml-auto">
          {/* Botão de WhatsApp */}
          <button
            type="button"
            onClick={() => onSendWhatsApp(budget)}
            className="flex h-12 items-center justify-center gap-1 bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/20 px-3.5 rounded-lg text-xs font-bold hover:bg-[#25D366]/20 transition-all cursor-pointer focus:outline-none"
            title="Enviar pelo WhatsApp"
          >
            <MessageSquare className="h-4 w-4" />
            Enviar
          </button>

          {/* Gerar PDF */}
          <button
            type="button"
            onClick={() => onDownloadPDF(budget)}
            className="flex h-12 items-center justify-center gap-1 bg-red-500/10 text-red-400 border border-red-500/20 px-3 rounded-lg text-xs font-bold hover:bg-red-500/20 transition-all cursor-pointer focus:outline-none"
            title="Baixar Orçamento em PDF"
          >
            <FileDown className="h-4 w-4" />
            PDF
          </button>

          {/* Copiar Proposta */}
          <button
            type="button"
            onClick={() => onCopyToClipboard(budget)}
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-[#333333] text-zinc-400 hover:text-white transition-colors cursor-pointer focus:outline-none"
            title="Copiar proposta para colar em qualquer lugar"
          >
            {copiedId === budget.id ? (
              <Check className="h-4.5 w-4.5 text-neon" />
            ) : (
              <Copy className="h-4.5 w-4.5" />
            )}
          </button>

          {/* Editar */}
          <button
            type="button"
            onClick={() => onOpenEdit(budget)}
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-[#333333] text-zinc-400 hover:text-neon transition-colors cursor-pointer focus:outline-none"
            title="Editar Orçamento"
          >
            <Edit2 className="h-4 w-4" />
          </button>

          {/* Deletar */}
          <button
            type="button"
            onClick={() => onConfirmDelete(budget.id)}
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-[#333333] text-zinc-500 hover:text-red-400 hover:border-red-900/30 transition-colors cursor-pointer focus:outline-none"
            title="Excluir Orçamento"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Card>
  );
});

BudgetCard.displayName = 'BudgetCard';
