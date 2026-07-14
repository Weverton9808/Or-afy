/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Utilitários de formatação e cálculos matemáticos comuns.
 */

/**
 * Formata um número em formato de moeda brasileira (R$).
 * @param value Valor numérico a ser formatado.
 */
export const formatCurrency = (value: number): string => {
  if (value === undefined || value === null || isNaN(value)) return 'R$ 0,00';
  return `R$ ${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Formata um valor de área ou metragem linear com a unidade correta.
 * @param area O valor numérico.
 * @param unit A unidade de medida ('m²' ou 'ml').
 */
export const formatArea = (area: number, unit: string = 'm²'): string => {
  if (area === undefined || area === null || isNaN(area)) return `0 ${unit}`;
  return `${area.toLocaleString('pt-BR')} ${unit}`;
};

/**
 * Converte datas do formato americano (YYYY-MM-DD) para o brasileiro (DD/MM/YYYY).
 * @param dateStr String de data no formato YYYY-MM-DD.
 */
export const formatDateToBRL = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

/**
 * Formata o número de telefone no padrão brasileiro (11) 99999-9999 ou (11) 9999-9999.
 * @param phone String contendo os números.
 */
export const formatPhone = (phone: string): string => {
  if (!phone) return '';
  const cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.length === 11) {
    return `(${cleanPhone.slice(0, 2)}) ${cleanPhone.slice(2, 7)}-${cleanPhone.slice(7)}`;
  }
  if (cleanPhone.length === 10) {
    return `(${cleanPhone.slice(0, 2)}) ${cleanPhone.slice(2, 6)}-${cleanPhone.slice(6)}`;
  }
  return phone;
};
