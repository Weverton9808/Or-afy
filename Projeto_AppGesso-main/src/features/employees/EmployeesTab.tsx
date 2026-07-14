/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { Card, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { 
  Users, 
  Trash2, 
  Edit, 
  Phone, 
  Calendar, 
  Eye, 
  UserPlus, 
  Award,
  CircleDot
} from 'lucide-react';
import { Employee } from '../../types';
import { formatCurrency, formatPhone } from '../../utils/format';

interface EmployeeCardProps {
  emp: Employee;
  history: { totalEarned: number; totalDays: number };
  onOpenHistory: (emp: Employee) => void;
  onOpenEdit: (emp: Employee) => void;
  onConfirmDelete: (emp: Employee) => void;
}

// Componente de Card Memoizado para otimização de renderização
const EmployeeCard: React.FC<EmployeeCardProps> = React.memo(({ 
  emp, 
  history, 
  onOpenHistory, 
  onOpenEdit, 
  onConfirmDelete 
}) => {
  return (
    <Card className="flex flex-col justify-between border-[#333333] h-full">
      <div className="space-y-4">
        {/* Nome e Especialidade */}
        <div className="flex items-start justify-between">
          <div>
            <h4 className="text-lg font-bold text-white tracking-tight">{emp.name}</h4>
            <span
              className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider mt-1 ${
                emp.role === 'gesseiro'
                  ? 'bg-neon/10 text-neon'
                  : 'bg-sky-400/10 text-sky-400'
              }`}
            >
              {emp.role === 'gesseiro' ? 'Gesseiro' : 'Ajudante'}
            </span>
          </div>

          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              emp.active
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-zinc-500/10 text-zinc-500'
            }`}
          >
            {emp.active ? 'Ativo' : 'Inativo'}
          </span>
        </div>

        {/* Detalhes de Contato e Diária */}
        <div className="space-y-2 text-sm text-zinc-400 border-t border-[#333333]/60 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">Valor da Diária</span>
            <strong className="text-white font-mono">
              {formatCurrency(emp.dailyRate)}
            </strong>
          </div>
          {emp.phone && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500">Telefone</span>
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3 text-neon" />
                {formatPhone(emp.phone)}
              </span>
            </div>
          )}
        </div>

        {/* Painel Acumulado Financeiro */}
        <div className="rounded-xl bg-zinc-900/60 border border-[#333333] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Trabalhado</span>
            <span>Dias Escalados</span>
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-base font-black text-neon font-mono">
              {formatCurrency(history.totalEarned)}
            </span>
            <span className="text-sm font-bold text-zinc-300">
              {history.totalDays} {history.totalDays === 1 ? 'dia' : 'dias'}
            </span>
          </div>
        </div>
      </div>

      {/* Ações com suporte Touch aprimorado (Tamanho mínimo de 48px para facilitar o clique) */}
      <div className="flex items-center justify-between gap-2 border-t border-[#333333]/60 mt-4 pt-3">
        <button
          type="button"
          onClick={() => onOpenHistory(emp)}
          className="flex min-h-[48px] items-center gap-1.5 rounded-lg bg-zinc-900 border border-[#333333] px-4 text-xs font-bold text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors focus:outline-none"
        >
          <Eye className="h-4 w-4 text-neon" />
          Ver Histórico
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenEdit(emp)}
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-[#333333] text-zinc-400 hover:text-neon transition-colors focus:outline-none"
            title="Editar Colaborador"
          >
            <Edit className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onConfirmDelete(emp)}
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-900 border border-[#333333] text-zinc-500 hover:text-red-400 hover:border-red-900/30 transition-colors focus:outline-none"
            title="Excluir Colaborador"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>
    </Card>
  );
});

EmployeeCard.displayName = 'EmployeeCard';

export const EmployeesTab: React.FC = () => {
  const { employees, addEmployee, updateEmployee, deleteEmployee, getEmployeeHistory } = useApp();

  // State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [historyModalEmployee, setHistoryModalEmployee] = useState<Employee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [role, setRole] = useState<'gesseiro' | 'ajudante'>('gesseiro');
  const [dailyRate, setDailyRate] = useState<number | ''>('');
  const [phone, setPhone] = useState('');
  const [active, setActive] = useState(true);

  // Open Add Modal
  const handleOpenAdd = useCallback(() => {
    setEditingEmployee(null);
    setName('');
    setRole('gesseiro');
    setDailyRate('');
    setPhone('');
    setActive(true);
    setIsModalOpen(true);
  }, []);

  // Open Edit Modal
  const handleOpenEdit = useCallback((emp: Employee) => {
    setEditingEmployee(emp);
    setName(emp.name);
    setRole(emp.role);
    setDailyRate(emp.dailyRate);
    setPhone(emp.phone);
    setActive(emp.active);
    setIsModalOpen(true);
  }, []);

  // Submit Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || dailyRate === '') {
      alert('Por favor, preencha o nome e o valor da diária.');
      return;
    }

    const employeeData = {
      name,
      role,
      dailyRate: Number(dailyRate),
      phone,
      active,
    };

    if (editingEmployee) {
      updateEmployee(editingEmployee.id, employeeData);
    } else {
      addEmployee(employeeData);
    }
    setIsModalOpen(false);
  };

  // Open History Detail Modal
  const handleOpenHistory = useCallback((emp: Employee) => {
    setHistoryModalEmployee(emp);
  }, []);

  // Confirm delete handler
  const handleConfirmDelete = useCallback((emp: Employee) => {
    setEmployeeToDelete(emp);
  }, []);

  // KPIs memoizados para evitar recalcular em re-renders desnecessários
  const totalEmployeesCount = employees.length;
  const activeCount = useMemo(() => employees.filter(e => e.active).length, [employees]);
  const gesseirosCount = useMemo(() => employees.filter(e => e.role === 'gesseiro').length, [employees]);
  const ajudantesCount = useMemo(() => employees.filter(e => e.role === 'ajudante').length, [employees]);

  // Obter históricos calculados de forma memoizada
  const employeesHistoryMap = useMemo(() => {
    const map: Record<string, { totalEarned: number; totalDays: number }> = {};
    employees.forEach(emp => {
      const hist = getEmployeeHistory(emp.id);
      map[emp.id] = {
        totalEarned: hist.totalEarned,
        totalDays: hist.totalDays
      };
    });
    return map;
  }, [employees, getEmployeeHistory]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="h-6 w-6 text-neon" />
            Equipe & Diárias
          </h2>
          <p className="text-sm text-zinc-400">
            Gerencie profissionais de gesso e drywall e acompanhe os valores acumulados a pagar por dia trabalhado.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-neon px-5 py-3 text-sm font-semibold text-[#121212] transition-all hover:opacity-90 neon-glow focus:outline-none cursor-pointer"
        >
          <UserPlus className="h-5 w-5" />
          Novo Colaborador
        </button>
      </div>

      {/* KPI Panel */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card hoverEffect={false} className="border-l-4 border-neon">
          <CardContent className="flex items-center justify-between py-4">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Profissionais Ativos</p>
              <h3 className="text-2xl font-bold text-white mt-1">
                {activeCount} <span className="text-xs text-zinc-500 font-normal">de {totalEmployeesCount}</span>
              </h3>
            </div>
            <div className="rounded-lg bg-neon/10 p-2.5 text-neon">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect={false} className="border-l-4 border-sky-500">
          <CardContent className="flex items-center justify-between py-4">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Gesseiros Especializados</p>
              <h3 className="text-2xl font-bold text-sky-400 mt-1">{gesseirosCount}</h3>
            </div>
            <div className="rounded-lg bg-sky-950/20 p-2.5 text-sky-400">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card hoverEffect={false} className="border-l-4 border-purple-500">
          <CardContent className="flex items-center justify-between py-4">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Ajudantes Gerais</p>
              <h3 className="text-2xl font-bold text-purple-400 mt-1">{ajudantesCount}</h3>
            </div>
            <div className="rounded-lg bg-purple-950/20 p-2.5 text-purple-400">
              <CircleDot className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Grid de Funcionários */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {employees.length > 0 ? (
          employees.map((emp) => (
            <EmployeeCard
              key={emp.id}
              emp={emp}
              history={employeesHistoryMap[emp.id] || { totalEarned: 0, totalDays: 0 }}
              onOpenHistory={handleOpenHistory}
              onOpenEdit={handleOpenEdit}
              onConfirmDelete={handleConfirmDelete}
            />
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center bg-[#1e1e1e] rounded-xl border border-[#333333]">
            <Users className="h-12 w-12 text-zinc-600 mb-3" />
            <p className="text-zinc-400 font-medium">Nenhum gesseiro ou ajudante cadastrado.</p>
            <p className="text-xs text-zinc-500 mt-1">
              Registre a equipe de obras e configure o valor de suas diárias individuais.
            </p>
          </div>
        )}
      </div>

      {/* Modal de Cadastro / Edição */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEmployee ? 'Editar Colaborador' : 'Novo Colaborador'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Nome Completo do Profissional *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Roberto Ramos"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Especialidade / Cargo
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'gesseiro' | 'ajudante')}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white focus:border-neon focus:outline-none"
              >
                <option value="gesseiro">Gesseiro Profissional</option>
                <option value="ajudante">Ajudante Geral</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Valor da Diária (R$) *
              </label>
              <input
                type="number"
                required
                min="0"
                placeholder="Ex: 180"
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
              Telefone / WhatsApp
            </label>
            <input
              type="text"
              placeholder="Ex: (11) 98888-8888"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-[#333333] bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-neon focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="active"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded text-neon focus:ring-neon bg-zinc-900 border-[#333333] h-4 w-4"
            />
            <label htmlFor="active" className="text-sm text-zinc-300 font-medium select-none cursor-pointer">
              Disponível / Ativo na Equipe (Aparecerá na escala da agenda)
            </label>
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
              {editingEmployee ? 'Salvar Alterações' : 'Adicionar Profissional'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal de Histórico de Obras Detalhado */}
      <Modal
        isOpen={historyModalEmployee !== null}
        onClose={() => setHistoryModalEmployee(null)}
        title={`Extrato de Diárias: ${historyModalEmployee?.name}`}
      >
        {historyModalEmployee && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-zinc-950 p-4 rounded-xl border border-[#333333]">
              <div>
                <span className="text-xs text-zinc-500 uppercase block font-semibold">Valor da Diária</span>
                <span className="text-base font-bold text-white">
                  {formatCurrency(historyModalEmployee.dailyRate)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-zinc-500 uppercase block font-semibold">Total a Receber</span>
                <span className="text-xl font-extrabold text-neon font-mono">
                  {formatCurrency(getEmployeeHistory(historyModalEmployee.id).totalEarned)}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <h5 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Escalas Realizadas / Ativas</h5>
              
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {getEmployeeHistory(historyModalEmployee.id).works.length > 0 ? (
                  getEmployeeHistory(historyModalEmployee.id).works.map((w, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-zinc-900/60 border border-[#333333]/50 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{w.title}</p>
                        <span className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5">
                          <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                          {w.startDate.split('-').reverse().join('/')} a {w.endDate.split('-').reverse().join('/')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between sm:text-right sm:flex-col gap-2 border-t sm:border-t-0 border-[#333333]/60 pt-2 sm:pt-0">
                        <span className="text-xs text-zinc-400 sm:font-semibold">
                          {w.days} {w.days === 1 ? 'dia' : 'dias'}
                        </span>
                        <strong className="text-sm text-neon font-mono">
                          + {formatCurrency(w.earned)}
                        </strong>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center py-6 text-center border border-dashed border-[#333333] rounded-lg">
                    <Calendar className="h-8 w-8 text-zinc-700 mb-2" />
                    <p className="text-xs text-zinc-500">Este profissional ainda não foi escalado em nenhuma obra.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-[#333333] pt-4 mt-6">
              <button
                type="button"
                onClick={() => setHistoryModalEmployee(null)}
                className="rounded-lg bg-neon px-5 py-2 text-xs font-bold text-[#121212] hover:opacity-90 neon-glow cursor-pointer min-h-[48px] flex items-center justify-center"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal de Confirmação de Exclusão de Colaborador */}
      <AnimatePresence>
        {employeeToDelete && (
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
                  Tem certeza que deseja excluir o colaborador <strong className="text-white">{employeeToDelete.name}</strong> permanentemente? 
                  <strong className="text-red-400 block mt-1">Ele será removido de todas as escalas futuras de obras e histórico.</strong>
                  Esta ação não pode ser desfeita.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#333333]/40">
                <button
                  type="button"
                  onClick={() => setEmployeeToDelete(null)}
                  className="rounded-lg border border-[#333333] bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors focus:outline-none min-h-[48px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteEmployee(employeeToDelete.id);
                    setEmployeeToDelete(null);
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
