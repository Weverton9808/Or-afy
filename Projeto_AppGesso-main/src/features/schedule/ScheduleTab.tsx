/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { calculateDaysBetween } from '../../services/storage';
import { 
  Calendar as CalendarIcon, 
  Users, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  UserPlus, 
  Plus, 
  ChevronRight, 
  ChevronLeft,
  Info,
  Edit,
  Hammer
} from 'lucide-react';
import { WorkEvent, Employee } from '../../types';

export const ScheduleTab: React.FC = () => {
  const { 
    events, 
    budgets, 
    employees, 
    updateEvent, 
    deleteEvent,
    addEvent
  } = useApp();

  // State
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  
  const getTodayStr = () => {
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const todayStr = getTodayStr();

  const [selectedDayStr, setSelectedDayStr] = useState<string>(todayStr);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<WorkEvent | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'planned' | 'in_progress' | 'completed'>('all');

  // Form Fields
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [eventStatus, setEventStatus] = useState<WorkEvent['status']>('planned');
  const [allocatedEmployeeIds, setAllocatedEmployeeIds] = useState<string[]>([]);
  const [selectedBudgetId, setSelectedBudgetId] = useState('');

  // Handle Opening Edit/Allocation Modal
  const handleOpenEdit = (event: WorkEvent) => {
    setSelectedEvent(event);
    setTitle(event.title);
    setStartDate(event.startDate);
    setEndDate(event.endDate);
    setEventStatus(event.status);
    setAllocatedEmployeeIds(event.employeeIds);
    setSelectedBudgetId(event.budgetId);
    setIsModalOpen(true);
  };

  // Toggle Employee Allocation in Form
  const handleToggleEmployee = (id: string) => {
    setAllocatedEmployeeIds((prev) =>
      prev.includes(id) ? prev.filter((empId) => empId !== id) : [...prev, id]
    );
  };

  // Submit Allocation Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      alert('Por favor, informe as datas de início e término.');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      alert('A data de término não pode ser anterior à data de início.');
      return;
    }

    if (selectedEvent) {
      updateEvent(selectedEvent.id, {
        title,
        startDate,
        endDate,
        status: eventStatus,
        employeeIds: allocatedEmployeeIds,
      });
    }
    setIsModalOpen(false);
  };

  // Helper: Get related client/budget info
  const getBudgetInfo = (budgetId: string) => {
    return budgets.find((b) => b.id === budgetId);
  };

  // Filter events
  const filteredEvents = events.filter((e) => {
    if (e.status === 'cancelled') return false; // Não exibe cancelados na listagem primária
    if (statusFilter === 'all') return true;
    return e.status === statusFilter;
  });

  // Calendar Handlers & Helpers
  const prevMonth = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev.getFullYear(), prev.getMonth() - 1, 1);
      return d;
    });
  };

  const nextMonth = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev.getFullYear(), prev.getMonth() + 1, 1);
      return d;
    });
  };

  const getLocalDateString = (year: number, month: number, day: number) => {
    const tempDate = new Date(year, month, day);
    const finalY = tempDate.getFullYear();
    const finalM = String(tempDate.getMonth() + 1).padStart(2, '0');
    const finalD = String(tempDate.getDate()).padStart(2, '0');
    return `${finalY}-${finalM}-${finalD}`;
  };

  const formatMonthHeader = (date: Date) => {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    return `${months[date.getMonth()]} de ${date.getFullYear()}`;
  };

  const formatDateToPortuguese = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    
    const date = new Date(year, month, day);
    const weekdays = [
      'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 
      'Quinta-feira', 'Sexta-feira', 'Sábado'
    ];
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    
    return `${weekdays[date.getDay()]}, ${day} de ${months[month]} de ${year}`;
  };

  // Generate Month Grid
  const generateCells = () => {
    const cells = [];
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevTotalDays = new Date(year, month, 0).getDate();

    // Days from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevTotalDays - i;
      const dateStr = getLocalDateString(year, month - 1, d);
      cells.push({
        dateStr,
        isCurrentMonth: false,
        dayNum: d
      });
    }

    // Days from current month
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = getLocalDateString(year, month, d);
      cells.push({
        dateStr,
        isCurrentMonth: true,
        dayNum: d
      });
    }

    // Days from next month
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const dateStr = getLocalDateString(year, month + 1, d);
      cells.push({
        dateStr,
        isCurrentMonth: false,
        dayNum: d
      });
    }

    return cells;
  };

  const cells = generateCells();

  // Calculate current date metrics
  const activeWorksCount = events.filter((e) => e.status === 'in_progress').length;
  const plannedWorksCount = events.filter((e) => e.status === 'planned').length;
  const completedWorksCount = events.filter((e) => e.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <CalendarIcon className="h-6 w-6 text-neon" />
            Agenda & Alocação de Equipes
          </h2>
          <p className="text-sm text-zinc-400">
            Escalar gesseiros, gerenciar prazos e acompanhar o andamento de cada obra ativa.
          </p>
        </div>
      </div>

      {/* KPI Panel */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card hoverEffect={false} className="border-l-4 border-blue-500">
          <CardContent className="flex items-center justify-between py-1">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider font-sans">Obras Planejadas</p>
              <h3 className="text-2xl font-bold text-blue-400 mt-1">{plannedWorksCount}</h3>
            </div>
            <div className="rounded-lg bg-blue-950/20 p-2 text-blue-400">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect={false} className="border-l-4 border-amber-500">
          <CardContent className="flex items-center justify-between py-1">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Obras Em Andamento</p>
              <h3 className="text-2xl font-bold text-amber-400 mt-1">{activeWorksCount}</h3>
            </div>
            <div className="rounded-lg bg-amber-950/20 p-2 text-amber-400">
              <Hammer className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect={false} className="border-l-4 border-neon">
          <CardContent className="flex items-center justify-between py-1">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Entregas Concluídas</p>
              <h3 className="text-2xl font-bold text-neon mt-1">{completedWorksCount}</h3>
            </div>
            <div className="rounded-lg bg-neon/10 p-2 text-neon">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Abas de Modo de Visualização */}
      <div className="flex gap-2 bg-[#1a1a1a]/40 p-1.5 rounded-xl border border-[#333333]/80 self-start inline-flex w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setViewMode('calendar')}
          className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all flex-1 sm:flex-initial ${
            viewMode === 'calendar'
              ? 'bg-neon text-[#121212] neon-glow font-extrabold'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <CalendarIcon className="h-4 w-4" />
          Calendário de Obras
        </button>
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all flex-1 sm:flex-initial ${
            viewMode === 'list'
              ? 'bg-neon text-[#121212] neon-glow font-extrabold'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4" />
          Lista de Obras ({filteredEvents.length})
        </button>
      </div>

      {/* Visualização de Calendário */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
          {/* Calendário Mensal */}
          <div className="lg:col-span-2 space-y-4">
            <Card hoverEffect={false} className="border-[#333333] p-4 text-left">
              {/* Header do Calendário */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider text-neon">Calendário Mensal</h3>
                  <p className="text-xs text-zinc-400">Clique em qualquer dia para ver os detalhes ou agendar escalas.</p>
                </div>
                <div className="flex items-center gap-1 bg-zinc-950 border border-[#333333] rounded-lg p-1 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={prevMonth}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded transition-colors focus:outline-none"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-bold text-zinc-200 px-3 min-w-[130px] text-center uppercase tracking-wider font-mono">
                    {formatMonthHeader(currentDate)}
                  </span>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded transition-colors focus:outline-none"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Dias da Semana */}
              <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
                  <span key={day} className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 py-1 font-mono">
                    {day}
                  </span>
                ))}
              </div>

              {/* Grid de Dias */}
              <div className="grid grid-cols-7 gap-1.5">
                {cells.map((cell, index) => {
                  const dayEvents = events.filter(evt => {
                    if (evt.status === 'cancelled') return false;
                    return cell.dateStr >= evt.startDate && cell.dateStr <= evt.endDate;
                  });

                  const isSelected = cell.dateStr === selectedDayStr;
                  const isToday = cell.dateStr === todayStr;
                  const hasService = dayEvents.length > 0;

                  // Determine color scheme based on status of events
                  let serviceColorClass = '';
                  if (hasService && cell.isCurrentMonth) {
                    const statuses = dayEvents.map(e => e.status);
                    if (statuses.includes('in_progress')) {
                      serviceColorClass = 'border-b-2 border-b-amber-500 bg-amber-950/10 hover:bg-amber-950/20';
                    } else if (statuses.includes('planned')) {
                      serviceColorClass = 'border-b-2 border-b-blue-500 bg-blue-950/10 hover:bg-blue-950/20';
                    } else {
                      serviceColorClass = 'border-b-2 border-b-neon bg-neon/5 hover:bg-neon/10';
                    }
                  }

                  return (
                    <button
                      key={`${cell.dateStr}-${index}`}
                      type="button"
                      onClick={() => setSelectedDayStr(cell.dateStr)}
                      className={`relative min-h-[55px] sm:min-h-[85px] p-2 text-left rounded-lg transition-all border flex flex-col justify-between focus:outline-none ${
                        cell.isCurrentMonth
                          ? 'bg-zinc-900/60 border-[#333333]/50 text-zinc-200 hover:bg-zinc-800/40'
                          : 'bg-zinc-950/15 border-transparent text-zinc-600 opacity-25 hover:opacity-40'
                      } ${serviceColorClass} ${
                        isSelected 
                          ? 'border-neon ring-1 ring-neon bg-neon/10' 
                          : ''
                      }`}
                    >
                      {/* Topo do Card da Célula */}
                      <div className="flex items-center justify-between w-full">
                        <span className={`text-xs font-mono font-bold ${
                          isSelected ? 'text-neon text-sm' : isToday ? 'text-blue-400' : 'text-zinc-400'
                        }`}>
                          {cell.dayNum}
                        </span>
                        {isToday && (
                          <span className="text-[8px] uppercase font-black tracking-wider text-blue-400 bg-blue-500/15 px-1 py-0.5 rounded font-sans shrink-0">
                            Hoje
                          </span>
                        )}
                      </div>

                      {/* Conteúdo inferior (Visível em Telas Médias/Grandes) */}
                      <div className="hidden sm:flex flex-col gap-1 w-full mt-2">
                        {hasService && cell.isCurrentMonth ? (
                          <>
                            {dayEvents.slice(0, 2).map((evt) => {
                              let statusDot = 'bg-blue-400';
                              if (evt.status === 'in_progress') statusDot = 'bg-amber-400';
                              if (evt.status === 'completed') statusDot = 'bg-neon';

                              return (
                                <div
                                  key={evt.id}
                                  className="text-[9px] font-bold text-zinc-200 px-1.5 py-0.5 rounded truncate bg-zinc-950/80 border border-zinc-800/80 flex items-center gap-1"
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${statusDot} shrink-0`} />
                                  <span className="truncate">{evt.title}</span>
                                </div>
                              );
                            })}
                            {dayEvents.length > 2 && (
                              <span className="text-[8px] text-zinc-500 font-extrabold pl-1 font-mono">
                                + {dayEvents.length - 2} obras
                              </span>
                            )}
                          </>
                        ) : (
                          cell.isCurrentMonth && (
                            <span className="text-[8px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/20 border border-emerald-500/15 py-0.5 rounded text-center block w-full">
                              Livre
                            </span>
                          )
                        )}
                      </div>

                      {/* Mobile Indicator Dots (Apenas celular) */}
                      <div className="sm:hidden flex items-center gap-0.5 mt-1 justify-center w-full">
                        {hasService && cell.isCurrentMonth ? (
                          dayEvents.slice(0, 3).map((evt, i) => {
                            let dotColor = 'bg-blue-400';
                            if (evt.status === 'in_progress') dotColor = 'bg-amber-400';
                            if (evt.status === 'completed') dotColor = 'bg-neon';
                            return (
                              <span key={i} className={`h-1 w-1 rounded-full ${dotColor}`} />
                            );
                          })
                        ) : (
                          cell.isCurrentMonth && (
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/85" />
                          )
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Legenda */}
              <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[#333333]/50 mt-4 pt-3.5 text-[9px] text-zinc-400 uppercase font-bold tracking-wider font-mono">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-zinc-800 border border-emerald-500/30" />
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 -ml-3.5 mr-2" />
                  Dia Disponível (Livre)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-blue-950/15 border-b-2 border-b-blue-500" />
                  Serviço Planejado
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-amber-950/15 border-b-2 border-b-amber-500" />
                  Obra em Execução
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded bg-neon/5 border-b-2 border-b-neon" />
                  Entrega Concluída
                </span>
              </div>
            </Card>
          </div>

          {/* Painel de Detalhes do Dia Selecionado */}
          <div className="space-y-4">
            <Card hoverEffect={false} className="border-[#333333] p-4 flex flex-col h-full justify-between text-left">
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 block">Detalhamento da Data</span>
                <h3 className="text-sm font-extrabold text-white mt-1 leading-normal pb-3 border-b border-[#333333]/40 font-sans">
                  {formatDateToPortuguese(selectedDayStr)}
                </h3>

                {/* Eventos do dia selecionado */}
                <div className="mt-4 space-y-3">
                  {(() => {
                    const dayEvents = events.filter(evt => {
                      if (evt.status === 'cancelled') return false;
                      return selectedDayStr >= evt.startDate && selectedDayStr <= evt.endDate;
                    });

                    if (dayEvents.length === 0) {
                      return (
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-4 text-left space-y-2.5">
                          <div className="flex items-center gap-2 text-emerald-400">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <h4 className="text-xs font-black uppercase tracking-wider">Disponível para Serviços</h4>
                          </div>
                          <p className="text-xs text-zinc-300 leading-relaxed">
                            Nenhuma obra ou serviço agendado para este dia! O seu cronograma está totalmente disponível e livre para agendamentos.
                          </p>
                          <div className="text-[10px] text-zinc-500 leading-normal border-t border-emerald-500/10 pt-2 space-y-1">
                            <p className="font-semibold text-zinc-400">💡 Como funciona o agendamento?</p>
                            <p>Os agendamentos de obras são criados automaticamente a partir de orçamentos aprovados na aba de <strong className="text-neon font-bold">Orçamentos</strong>.</p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-amber-400 pb-1">
                          <Clock className="h-4 w-4 text-neon" />
                          <h4 className="text-xs font-black uppercase tracking-wider">
                            {dayEvents.length} {dayEvents.length === 1 ? 'Serviço Agendado' : 'Serviços Agendados'}
                          </h4>
                        </div>

                        {dayEvents.map(evt => {
                          const budget = getBudgetInfo(evt.budgetId);
                          const durationDays = calculateDaysBetween(evt.startDate, evt.endDate);
                          const allocatedWorkers = employees.filter((emp) => evt.employeeIds.includes(emp.id));

                          return (
                            <div key={evt.id} className="rounded-xl border border-[#333333] bg-zinc-950/50 p-3.5 space-y-2.5 text-left hover:border-zinc-700/60 transition-colors">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`rounded-full px-2.5 py-0.5 text-[8px] font-bold uppercase tracking-wider ${
                                  evt.status === 'completed'
                                    ? 'bg-neon/10 text-neon'
                                    : evt.status === 'in_progress'
                                    ? 'bg-amber-500/10 text-amber-400'
                                    : 'bg-blue-500/10 text-blue-400'
                                }`}>
                                  {evt.status === 'completed' && 'Concluída'}
                                  {evt.status === 'in_progress' && 'Em Execução'}
                                  {evt.status === 'planned' && 'Planejada'}
                                </span>
                                <span className="text-[9px] text-zinc-500 font-mono">ID: {evt.id}</span>
                              </div>

                              <h5 className="text-sm font-bold text-white tracking-tight leading-tight">{evt.title}</h5>

                              {budget && (
                                <div className="text-[11px] text-zinc-400 space-y-1 bg-zinc-900/40 p-2.5 rounded border border-zinc-800/40">
                                  <p><span className="text-zinc-500 font-semibold">Cliente:</span> {budget.clientName}</p>
                                  <p className="truncate"><span className="text-zinc-500 font-semibold">Endereço:</span> {budget.clientAddress}</p>
                                  <p><span className="text-zinc-500 font-semibold">Duração:</span> {evt.startDate.split('-').reverse().join('/')} a {evt.endDate.split('-').reverse().join('/')} ({durationDays} dias)</p>
                                </div>
                              )}

                              <div className="flex items-center justify-between pt-1 text-[10px] border-t border-[#333333]/30">
                                <span className="text-zinc-400 font-medium flex items-center gap-1">
                                  <Users className="h-3 w-3 text-neon" />
                                  Profissionais Escalados: <strong className="text-white font-bold">{allocatedWorkers.length}</strong>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(evt)}
                                  className="text-neon hover:underline font-extrabold uppercase tracking-wide text-[9px] focus:outline-none"
                                >
                                  Gerenciar Equipe
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Informação do Dia */}
              <div className="mt-6 border-t border-[#333333]/40 pt-4 flex items-start gap-2.5 bg-zinc-950/20 p-3 rounded-xl border border-zinc-900">
                <Info className="h-4 w-4 text-neon shrink-0 mt-0.5" />
                <p className="text-[10px] text-zinc-400 leading-relaxed font-sans">
                  Lembre-se: os custos operacionais com diárias de colaboradores são integrados ao Financeiro de cada obra.
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Visualização de Lista de Obras */}
      {viewMode === 'list' && (
        <div className="space-y-4 text-left">
          {/* Filtros de Status */}
          <div className="flex gap-2 bg-[#1a1a1a]/40 p-1.5 rounded-xl border border-[#333333]/80 self-start inline-flex w-full sm:w-auto overflow-x-auto">
            {(['all', 'planned', 'in_progress', 'completed'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`rounded-lg px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                  statusFilter === filter
                    ? 'bg-zinc-800 text-neon border border-zinc-700/60'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {filter === 'all' && 'Todas as Obras'}
                {filter === 'planned' && 'Planejadas'}
                {filter === 'in_progress' && 'Em Execução'}
                {filter === 'completed' && 'Concluídas'}
              </button>
            ))}
          </div>

          {/* Lista de Obras e Agenda */}
          <div className="space-y-4">
            {filteredEvents.length > 0 ? (
              filteredEvents.map((evt) => {
                const budget = getBudgetInfo(evt.budgetId);
                const durationDays = calculateDaysBetween(evt.startDate, evt.endDate);
                const allocatedWorkers = employees.filter((emp) => evt.employeeIds.includes(emp.id));

                // Calcular custo total de mão de obra estimado para este evento
                const eventLaborCost = allocatedWorkers.reduce(
                  (sum, emp) => sum + emp.dailyRate * durationDays,
                  0
                );

                return (
                  <Card key={evt.id} className="border-[#333333]">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      
                      {/* Detalhes do Projeto */}
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              evt.status === 'completed'
                                ? 'bg-neon/10 text-neon'
                                : evt.status === 'in_progress'
                                ? 'bg-amber-500/10 text-amber-400'
                                : 'bg-blue-500/10 text-blue-400'
                            }`}
                          >
                            {evt.status === 'completed' && 'Concluída'}
                            {evt.status === 'in_progress' && 'Em Execução'}
                            {evt.status === 'planned' && 'Planejada'}
                          </span>
                          <span className="text-xs text-zinc-500 font-mono">ID: {evt.id}</span>
                        </div>

                        <h4 className="text-lg font-bold text-white tracking-tight">{evt.title}</h4>
                        
                        {budget ? (
                          <div className="text-sm text-zinc-400 flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-1">
                            <p>
                              <span className="text-zinc-500">Cliente:</span> {budget.clientName}
                            </p>
                            <p>
                              <span className="text-zinc-500">Área:</span> {budget.area} m²
                            </p>
                            <p>
                              <span className="text-zinc-500">Endereço:</span> {budget.clientAddress}
                            </p>
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-500">Orçamento de referência não encontrado.</p>
                        )}
                      </div>

                      {/* Cronograma de Datas */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-zinc-900/50 p-4 rounded-xl border border-zinc-800/60 md:w-auto">
                        <div className="space-y-1">
                          <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Período de Execução</span>
                          <p className="text-sm font-bold text-zinc-200">
                            {evt.startDate.split('-').reverse().join('/')} até {evt.endDate.split('-').reverse().join('/')}
                          </p>
                          <span className="text-xs text-zinc-400 block">
                            Duração: <strong className="text-neon">{durationDays} dias</strong> de trabalho
                          </span>
                        </div>

                        <div className="border-t sm:border-t-0 sm:border-l border-zinc-800 pt-3 sm:pt-0 sm:pl-4 space-y-1">
                          <span className="text-[10px] text-zinc-500 uppercase font-semibold block">Custo Mão de Obra</span>
                          <p className="text-sm font-bold text-red-400">
                            R$ {eventLaborCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                          <span className="text-[10px] text-zinc-500 block">Calculado dinamicamente</span>
                        </div>
                      </div>
                    </div>

                    {/* Funcionários Alocados */}
                    <div className="border-t border-[#333333] mt-4 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-zinc-500 flex items-center gap-1 font-semibold uppercase">
                          <Users className="h-4 w-4 text-zinc-500" />
                          Equipe Escalada ({allocatedWorkers.length}):
                        </span>
                        
                        {allocatedWorkers.length > 0 ? (
                          allocatedWorkers.map((emp) => (
                            <span
                              key={emp.id}
                              className="inline-flex items-center gap-1.5 rounded bg-[#121212] border border-[#333333] px-2.5 py-1 text-xs text-zinc-300"
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  emp.role === 'gesseiro' ? 'bg-neon' : 'bg-sky-400'
                                }`}
                              />
                              <span className="font-semibold">{emp.name}</span>
                              <span className="text-[10px] text-zinc-500 uppercase">({emp.role})</span>
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-amber-400 font-medium flex items-center gap-1">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Nenhum profissional escalado para este período.
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(evt)}
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-[#121212] border border-[#333333] px-4 py-2 text-xs font-bold text-zinc-300 hover:text-white hover:border-[#444444] transition-all self-end sm:self-auto"
                      >
                        <UserPlus className="h-4 w-4 text-neon" />
                        Gerenciar Equipe / Cronograma
                      </button>
                    </div>
                  </Card>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center bg-[#1e1e1e] rounded-xl border border-zinc-800">
                <CalendarIcon className="h-12 w-12 text-zinc-600 mb-3" />
                <p className="text-zinc-400 font-medium">Nenhuma obra agendada para este filtro.</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Dica: Aprove um orçamento na aba "Orçamentos" para gerar uma obra na agenda automaticamente.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Alocação e Cronograma */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Gerenciar Cronograma & Alocação"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] text-zinc-500 uppercase font-semibold">Projeto / Obra</span>
            <p className="text-base font-bold text-white">{title}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Data de Início *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-neon focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Data de Término *
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-neon focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Status da Obra
            </label>
            <select
              value={eventStatus}
              onChange={(e) => setEventStatus(e.target.value as WorkEvent['status'])}
              className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-neon focus:outline-none"
            >
              <option value="planned">Planejada (Aguardando início)</option>
              <option value="in_progress">Em Execução (Obra Ativa)</option>
              <option value="completed">Concluída (Entrega Realizada)</option>
            </select>
          </div>

          {/* Seleção de Profissionais */}
          <div className="space-y-2 border-t border-[#333333] pt-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-neon">
              Escalar Profissionais para esta Obra
            </label>
            <p className="text-xs text-zinc-400">
              Selecione gesseiros e ajudantes. O custo da diária será lançado no Financeiro.
            </p>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {employees.filter(e => e.active).length > 0 ? (
                employees
                  .filter((emp) => emp.active)
                  .map((emp) => {
                    const isAllocated = allocatedEmployeeIds.includes(emp.id);
                    return (
                      <button
                        type="button"
                        key={emp.id}
                        onClick={() => handleToggleEmployee(emp.id)}
                        className={`flex w-full items-center justify-between rounded-lg p-3 border text-left transition-all ${
                          isAllocated
                            ? 'bg-neon/10 border-neon text-white'
                            : 'bg-zinc-900 border-[#333333] text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isAllocated}
                            readOnly
                            className="rounded text-neon focus:ring-neon bg-zinc-900 border-[#333333] h-4 w-4"
                          />
                          <div>
                            <p className="text-sm font-semibold">{emp.name}</p>
                            <span className="text-[10px] uppercase font-bold text-zinc-500">
                              {emp.role === 'gesseiro' ? 'Gesseiro Profissional' : 'Ajudante Geral'}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-bold text-neon">
                          R$ {emp.dailyRate}/diária
                        </span>
                      </button>
                    );
                  })
              ) : (
                <p className="text-xs text-zinc-500">Nenhum funcionário ativo cadastrado.</p>
              )}
            </div>
          </div>

          {/* Dynamic summary of active selection cost */}
          {startDate && endDate && (
            <div className="bg-zinc-950 p-3 rounded-lg border border-[#333333] flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-medium">Dias de Trabalho:</span>
              <span className="text-white font-bold">{calculateDaysBetween(startDate, endDate)} dias</span>
              <span className="text-zinc-400 font-medium ml-4">Custo Diárias Estimado:</span>
              <span className="text-neon font-extrabold">
                R$ {(
                  allocatedEmployeeIds.reduce((sum, empId) => {
                    const e = employees.find((x) => x.id === empId);
                    return sum + (e ? e.dailyRate : 0);
                  }, 0) * calculateDaysBetween(startDate, endDate)
                ).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-[#333333] pt-4 mt-6">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg bg-[#121212] border border-[#333333] px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white"
            >
              Fechar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-neon px-5 py-2.5 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow transition-colors"
            >
              Salvar Escala & Datas
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
