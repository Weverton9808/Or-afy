/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import { Budget, BudgetService } from '../types';

/**
 * Formata um número como moeda brasileira (BRL)
 */
const formatCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
};

/**
 * Formata uma data para o padrão brasileiro
 */
const formatDate = (dateString: string): string => {
  try {
    const [year, month, day] = dateString.split('-');
    if (year && month && day) {
      return `${day}/${month}/${year}`;
    }
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString('pt-BR');
    }
  } catch (e) {
    // Ignore error
  }
  return dateString;
};

/**
 * Gera e baixa um relatório em PDF de um orçamento
 */
export const generateBudgetPDF = (budget: Budget): void => {
  // Inicializa o documento A4 em milímetros
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageHeight = 297;
  const pageWidth = 210;
  const marginX = 15;
  const contentWidth = pageWidth - 2 * marginX; // 180mm

  // Cores da paleta (Tema Clean com acentos elegantes)
  const COLOR_PRIMARY = [31, 41, 55]; // Charcoal profundo
  const COLOR_ACCENT = [16, 185, 129]; // Verde Esmeralda (Marca)
  const COLOR_TEXT_MAIN = [55, 65, 81]; // Cinza escuro para corpo de texto
  const COLOR_TEXT_LIGHT = [107, 114, 128]; // Cinza médio para descrições
  const COLOR_BG_LIGHT = [249, 250, 251]; // Fundo super claro para caixas
  const COLOR_LINE = [229, 231, 235]; // Cinza claro para bordas/linhas

  let currentY = 15;

  const companyName = typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_company_name') || 'DrywallPro' : 'DrywallPro';
  const companyLogo = typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_company_logo') || '' : '';

  const drawHeader = () => {
    // 1. Cabeçalho Principal (Letterhead escuro elegante)
    doc.setFillColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
    doc.rect(marginX, currentY, contentWidth, 26, 'F');

    // Detalhe lateral em verde esmeralda para branding premium
    doc.setFillColor(COLOR_ACCENT[0], COLOR_ACCENT[1], COLOR_ACCENT[2]);
    doc.rect(marginX, currentY, 4, 26, 'F');

    // Texto do Cabeçalho - Lado Esquerdo (com ou sem logo)
    if (companyLogo) {
      try {
        let format = 'PNG';
        if (companyLogo.includes('image/jpeg') || companyLogo.includes('image/jpg')) {
          format = 'JPEG';
        } else if (companyLogo.includes('image/webp')) {
          format = 'WEBP';
        }
        
        // Desenha a imagem da logo (redonda/quadrada, tamanho 18x18mm)
        doc.addImage(companyLogo, format, marginX + 8, currentY + 4, 18, 18);
        
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.text(companyName.toUpperCase(), marginX + 29, currentY + 11);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(209, 213, 219);
        doc.text('Soluções em Gesso e Drywall', marginX + 29, currentY + 18);
      } catch (e) {
        // Fallback em caso de erro no addImage
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text(companyName.toUpperCase(), marginX + 8, currentY + 11);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(209, 213, 219);
        doc.text('Soluções em Gesso, Forros, Divisórias e Decorações', marginX + 8, currentY + 18);
      }
    } else {
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.text(companyName.toUpperCase(), marginX + 8, currentY + 11);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(209, 213, 219);
      doc.text('Soluções em Gesso, Forros, Divisórias e Decorações', marginX + 8, currentY + 18);
    }

    // Texto do Cabeçalho - Lado Direito (Título do Documento)
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('ORÇAMENTO', pageWidth - marginX - 8, currentY + 11, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(209, 213, 219);
    doc.text(`Proposta #${budget.id.replace('bud-', '')}`, pageWidth - marginX - 8, currentY + 18, { align: 'right' });

    currentY += 26;
  };

  const drawClientInfo = () => {
    currentY += 6;

    // Caixa de Informações do Cliente
    doc.setFillColor(COLOR_BG_LIGHT[0], COLOR_BG_LIGHT[1], COLOR_BG_LIGHT[2]);
    doc.setDrawColor(COLOR_LINE[0], COLOR_LINE[1], COLOR_LINE[2]);
    doc.roundedRect(marginX, currentY, contentWidth, 34, 2, 2, 'FD');

    // Título da Seção
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(COLOR_ACCENT[0], COLOR_ACCENT[1], COLOR_ACCENT[2]);
    doc.text('INFORMAÇÕES DO CLIENTE', marginX + 6, currentY + 6);

    // Linha divisória fina
    doc.setDrawColor(243, 244, 246);
    doc.line(marginX + 6, currentY + 9, marginX + contentWidth - 6, currentY + 9);

    // Dados do Cliente (Duas colunas)
    doc.setTextColor(COLOR_TEXT_MAIN[0], COLOR_TEXT_MAIN[1], COLOR_TEXT_MAIN[2]);
    doc.setFontSize(9);

    // Coluna 1
    doc.setFont('helvetica', 'bold');
    doc.text('Cliente:', marginX + 6, currentY + 15);
    doc.setFont('helvetica', 'normal');
    doc.text(budget.clientName || 'Não Informado', marginX + 22, currentY + 15);

    doc.setFont('helvetica', 'bold');
    doc.text('Endereço:', marginX + 6, currentY + 22);
    doc.setFont('helvetica', 'normal');
    // Quebra o endereço caso seja muito longo
    const addrLines = doc.splitTextToSize(budget.clientAddress || 'Não Informado', 85);
    doc.text(addrLines, marginX + 22, currentY + 22);

    // Coluna 2
    const col2X = marginX + 110;
    doc.setFont('helvetica', 'bold');
    doc.text('Telefone:', col2X, currentY + 15);
    doc.setFont('helvetica', 'normal');
    doc.text(budget.clientPhone || 'Não Informado', col2X + 18, currentY + 15);

    doc.setFont('helvetica', 'bold');
    doc.text('Data Proposta:', col2X, currentY + 22);
    doc.setFont('helvetica', 'normal');
    doc.text(formatDate(budget.createdAt), col2X + 25, currentY + 22);

    doc.setFont('helvetica', 'bold');
    doc.text('Status:', col2X, currentY + 29);
    
    // Status text com cor diferenciada
    if (budget.status === 'approved') {
      doc.setTextColor(16, 185, 129); // Verde
      doc.setFont('helvetica', 'bold');
      doc.text('Aprovado', col2X + 14, currentY + 29);
    } else if (budget.status === 'rejected') {
      doc.setTextColor(239, 68, 68); // Vermelho
      doc.setFont('helvetica', 'bold');
      doc.text('Recusado', col2X + 14, currentY + 29);
    } else {
      doc.setTextColor(245, 158, 11); // Laranja/Pendente
      doc.setFont('helvetica', 'bold');
      doc.text('Pendente', col2X + 14, currentY + 29);
    }

    currentY += 34;
  };

  const drawTableHeader = (y: number) => {
    // Fundo do cabeçalho da tabela (cinza escuro)
    doc.setFillColor(75, 85, 99);
    doc.rect(marginX, y, contentWidth, 9, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);

    // Cabeçalhos das colunas
    // Col 1 (Descrição): 85mm (starts at 15)
    // Col 2 (Unid.): 15mm (starts at 100)
    // Col 3 (Quant.): 20mm (starts at 115)
    // Col 4 (R$/Unid.): 30mm (starts at 135)
    // Col 5 (Total): 30mm (starts at 165)
    doc.text('Item / Descrição do Serviço', marginX + 4, y + 6);
    doc.text('Unid.', marginX + 85 + 7.5, y + 6, { align: 'center' });
    doc.text('Quant.', marginX + 100 + 10, y + 6, { align: 'center' });
    doc.text('Preço Unit.', marginX + 120 + 15, y + 6, { align: 'center' });
    doc.text('Total (R$)', marginX + 150 + 15, y + 6, { align: 'center' });
  };

  // Inicializa o cabeçalho e informações
  drawHeader();
  drawClientInfo();

  currentY += 8;

  // Desenha cabeçalho da tabela
  drawTableHeader(currentY);
  currentY += 9;

  // Processa a lista de serviços para impressão
  let servicesList: BudgetService[] = [];
  if (budget.services && budget.services.length > 0) {
    servicesList = budget.services;
  } else {
    // Retrocompatibilidade se não houver serviços cadastrados
    servicesList = [
      {
        id: 'srv-default',
        description: budget.serviceDescription || 'Serviço de Gesso / Drywall Geral',
        unit: 'm²',
        area: budget.area || 0,
        valuePerSquareMeter: budget.valuePerSquareMeter || 0,
        totalValue: budget.totalValue || 0,
        materialCost: budget.materialCost || 0,
      },
    ];
  }

  // Desenha as linhas da tabela de serviços
  doc.setFontSize(8.5);
  servicesList.forEach((srv, idx) => {
    // Quebra o texto da descrição para evitar transbordo lateral
    const descLines = doc.splitTextToSize(srv.description, 80);
    const lineCount = descLines.length;
    // Calcula altura proporcional da linha baseada no número de linhas de texto
    const rowHeight = Math.max(8, lineCount * 4.5 + 3.5);

    // Verifica se a linha vai passar do limite da página (deixa margem inferior de 25mm para notas/assinaturas)
    if (currentY + rowHeight > pageHeight - 35) {
      // Cria nova página
      doc.addPage();
      currentY = 15;
      drawHeader();
      currentY += 8;
      drawTableHeader(currentY);
      currentY += 9;
      doc.setFontSize(8.5);
    }

    // Fundo zebrado (alternado) para facilitar leitura
    if (idx % 2 === 1) {
      doc.setFillColor(249, 250, 251);
      doc.rect(marginX, currentY, contentWidth, rowHeight, 'F');
    }

    // Bordas horizontais sutis entre itens
    doc.setDrawColor(243, 244, 246);
    doc.line(marginX, currentY + rowHeight, marginX + contentWidth, currentY + rowHeight);

    // Renderiza o texto
    doc.setTextColor(COLOR_TEXT_MAIN[0], COLOR_TEXT_MAIN[1], COLOR_TEXT_MAIN[2]);
    doc.setFont('helvetica', 'normal');

    // Col 1: Descrição (Multi-line)
    doc.text(descLines, marginX + 4, currentY + 5.5);

    // Outras colunas
    doc.text(srv.unit || 'm²', marginX + 85 + 7.5, currentY + 5.5, { align: 'center' });
    doc.text(srv.area.toString(), marginX + 100 + 10, currentY + 5.5, { align: 'center' });
    doc.text(formatCurrency(srv.valuePerSquareMeter), marginX + 120 + 15, currentY + 5.5, { align: 'center' });
    
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(srv.totalValue), marginX + 150 + 15, currentY + 5.5, { align: 'center' });

    currentY += rowHeight;
  });

  // Espaçador antes do resumo
  currentY += 6;

  // Garante que o resumo caiba na página
  if (currentY + 45 > pageHeight) {
    doc.addPage();
    currentY = 15;
    drawHeader();
    currentY += 8;
  }

  // Seção de Resumo e Valor Total (Posicionado no lado direito)
  const summaryWidth = 75;
  const summaryX = pageWidth - marginX - summaryWidth;

  // Caixa destacada para o Valor Total
  doc.setFillColor(240, 253, 250); // Fundo verde menta super claro
  doc.setDrawColor(16, 185, 129); // Borda verde esmeralda
  doc.roundedRect(summaryX, currentY, summaryWidth, 16, 1.5, 1.5, 'FD');

  doc.setTextColor(4, 120, 87); // Texto verde escuro para título
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('VALOR TOTAL DA PROPOSTA', summaryX + 6, currentY + 6);

  doc.setTextColor(6, 78, 59); // Verde escuríssimo para o valor
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(formatCurrency(budget.totalValue), summaryX + 6, currentY + 12);

  // Seção de Observações (Posicionado à esquerda do Valor Total)
  const notesWidth = contentWidth - summaryWidth - 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('OBSERVAÇÕES / TERMOS GERAIS', marginX, currentY + 4);

  // Linha fina de cabeçalho das notas
  doc.setDrawColor(COLOR_LINE[0], COLOR_LINE[1], COLOR_LINE[2]);
  doc.line(marginX, currentY + 6, marginX + notesWidth, currentY + 6);

  // Observações dinâmicas ou mensagem padrão profissional
  let notesText = budget.serviceDescription?.trim();
  if (!notesText) {
    notesText = 'Proposta comercial válida por 15 dias. Todo material e mão de obra inclusos estão especificados nos itens acima. Serviços adicionais não listados serão cobrados à parte mediante aprovação prévia. Garantia de 1 ano sobre defeitos de instalação.';
  } else {
    // Adiciona termos padrão caso o usuário tenha digitado observações
    notesText = `${notesText}\n\n* Validade do Orçamento: 15 dias corridos. Garantia de qualidade e excelência em acabamento de gesso e drywall.`;
  }

  // Obter Chave PIX do LocalStorage
  const storedPixKey = typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_pix_key') || '' : '';
  const storedPixType = typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_pix_type') || 'Chave Aleatória' : 'Chave Aleatória';
  const storedPixOwner = typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_pix_owner') || '' : '';
  const storedPixBank = typeof window !== 'undefined' ? localStorage.getItem('gesso_manager_pix_bank') || '' : '';

  if (storedPixKey) {
    const halfValue = budget.totalValue / 2;
    notesText += `\n\n* CONDIÇÃO DE PAGAMENTO (ENTRADA DE 50%):\n  Sinal de Entrada: R$ ${halfValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n  Chave PIX (${storedPixType}): ${storedPixKey}`;
    if (storedPixOwner) {
      notesText += `\n  Beneficiário: ${storedPixOwner}`;
    }
    if (storedPixBank) {
      notesText += `\n  Banco: ${storedPixBank}`;
    }
    notesText += `\n  O valor restante (50%) deve ser pago na conclusão dos serviços descritos acima.`;
  }

  doc.setTextColor(COLOR_TEXT_LIGHT[0], COLOR_TEXT_LIGHT[1], COLOR_TEXT_LIGHT[2]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const notesLines = doc.splitTextToSize(notesText, notesWidth);
  doc.text(notesLines, marginX, currentY + 11);

  currentY += 25;

  // Garante espaço para assinaturas
  if (currentY + 25 > pageHeight) {
    doc.addPage();
    currentY = 25;
  } else {
    currentY += 10;
  }

  // Linhas de Assinatura
  doc.setDrawColor(COLOR_LINE[0], COLOR_LINE[1], COLOR_LINE[2]);
  
  // Linha do Prestador (Esquerda)
  doc.line(marginX + 5, currentY + 10, marginX + 75, currentY + 10);
  doc.setTextColor(COLOR_TEXT_MAIN[0], COLOR_TEXT_MAIN[1], COLOR_TEXT_MAIN[2]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Responsável Técnico / Prestador', marginX + 40, currentY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setTextColor(COLOR_TEXT_LIGHT[0], COLOR_TEXT_LIGHT[1], COLOR_TEXT_LIGHT[2]);
  doc.text(companyName, marginX + 40, currentY + 17, { align: 'center' });

  // Linha do Cliente (Direita)
  const clientLineX = pageWidth - marginX - 75;
  doc.line(clientLineX + 5, currentY + 10, pageWidth - marginX - 5, currentY + 10);
  doc.setTextColor(COLOR_TEXT_MAIN[0], COLOR_TEXT_MAIN[1], COLOR_TEXT_MAIN[2]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Assinatura do Cliente / Aceite', clientLineX + 40, currentY + 14, { align: 'center' });
  doc.setFontSize(6.5);
  doc.setTextColor(COLOR_TEXT_LIGHT[0], COLOR_TEXT_LIGHT[1], COLOR_TEXT_LIGHT[2]);
  doc.text('Aceito em: ____/____/________', clientLineX + 40, currentY + 17, { align: 'center' });

  // Rodapé Estático da Página
  doc.setFontSize(7);
  doc.setTextColor(156, 163, 175);
  doc.text(
    `Este documento é um orçamento comercial formal gerado por ${companyName}.`,
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' }
  );

  // Salva o PDF com nome amigável do cliente e identificador
  const safeClientName = (budget.clientName || 'Cliente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^a-zA-Z0-9 ]/g, '') // Remove caracteres especiais
    .replace(/\s+/g, '_'); // Substitui espaços por underline

  doc.save(`Orcamento_${safeClientName}_${budget.id}.pdf`);
};
