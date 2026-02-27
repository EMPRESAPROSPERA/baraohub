/**
 * Hook para importar leads via planilha Excel
 */

/**
 * Hook para importar leads via planilha Excel
 * @deprecated Use useImportContacts from @/modules/comercial/_base/hooks instead
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useToast } from '@/core/ui/hooks/useToast';
import * as XLSX from 'xlsx';
import { type CreateContactData, useCreateContact } from '@/modules/comercial/_base/hooks';

export interface ImportLeadRow {
  name: string; // OBRIGATÓRIO
  email?: string;
  phone?: string;
  source?: string;
  status?: string;
  interest?: string;
  budget_range?: string;
  notes?: string;
}

export interface ImportResult {
  success: number;
  errors: number;
  errorDetails: string[];
}

export const useImportLeads = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();
  const createContact = useCreateContact();

  return useMutation({
    mutationFn: async (file: File): Promise<ImportResult> => {
      if (!companyScope?.companyId) {
        throw new Error('Empresa não identificada. Selecione uma empresa primeiro.');
      }

      // Ler arquivo Excel
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const data = XLSX.utils.sheet_to_json<ImportLeadRow>(worksheet);

      if (!data || data.length === 0) {
        throw new Error('Planilha vazia ou sem dados válidos');
      }

      // Validar e processar dados
      const leadsToInsert: unknown[] = [];
      const errorDetails: string[] = [];
      let successCount = 0;
      let errorCount = 0;

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const rowNumber = i + 2; // +2 porque linha 1 é cabeçalho e começa em 0

        // Mapear campos (suporta nomes em português e inglês)
        const name = row['Nome *'] || row['Nome'] || row.name || row['name'];
        const email = row['Email'] || row.email;
        const phone = row['Telefone'] || row.phone;
        const source = row['Origem'] || row.source;
        const status = row['Status'] || row.status;
        const interest = row['Interesse'] || row.interest;
        const budget_range = row['Faixa de Orçamento'] || row['Faixa de Orcamento'] || row.budget_range || row['Budget Range'];
        const notes = row['Notas'] || row.notes;

        // Validar nome (obrigatório)
        if (!name || typeof name !== 'string' || String(name).trim() === '') {
          errorDetails.push(`Linha ${rowNumber}: Nome é obrigatório`);
          errorCount++;
          continue;
        }

        // Validar status (se fornecido)
        const validStatuses = ['new', 'contacted', 'qualified', 'converted', 'lost'];
        const normalizedStatus = status ? String(status).toLowerCase().trim() : 'new';
        if (status && !validStatuses.includes(normalizedStatus)) {
          errorDetails.push(`Linha ${rowNumber}: Status inválido (${status}). Use: new, contacted, qualified, converted ou lost`);
          errorCount++;
          continue;
        }

        // Mapear status antigo para novo
        const statusMap: Record<string, string> = {
          'new': 'prospect',
          'contacted': 'lead',
          'qualified': 'qualified',
          'converted': 'customer',
          'lost': 'lost',
        };

        // Preparar contato para inserção
        leadsToInsert.push({
          name: String(name).trim(),
          email: email ? String(email).trim() : null,
          phone: phone ? String(phone).trim() : null,
          source: (source ? String(source).trim() : 'import') as unknown,
          status: (statusMap[normalizedStatus] || 'prospect') as unknown,
          interest: interest ? String(interest).trim() : null,
          budget_range: budget_range ? String(budget_range).trim() : null,
          notes: notes ? String(notes).trim() : null,
        });
      }

      if (leadsToInsert.length === 0) {
        throw new Error('Nenhum lead válido para importar');
      }

      // Inserir em lote usando hook unificado
      const insertPromises = leadsToInsert.map(contactData =>
        createContact.mutateAsync(contactData as CreateContactData)
      );

      const insertedData = await Promise.allSettled(insertPromises);
      
      // Contar sucessos
      successCount = insertedData.filter(result => result.status === 'fulfilled').length;
      
      // Coletar erros
      insertedData.forEach((result, index) => {
        if (result.status === 'rejected') {
          errorDetails.push(`Linha ${index + 2}: Erro ao importar - ${result.reason?.message || 'Erro desconhecido'}`);
          errorCount++;
        }
      });

      return {
        success: successCount,
        errors: errorCount,
        errorDetails,
      };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['marketing-leads'] });
      
      if (result.errors > 0) {
        toast({
          title: "Importação parcial",
          description: `${result.success} leads importados com sucesso. ${result.errors} erros encontrados.`,
          variant: "default",
        });
      } else {
        toast({
          title: "Importação concluída!",
          description: `${result.success} leads importados com sucesso.`,
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao importar leads",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};

/**
 * Gera um modelo de planilha Excel para importação de leads
 */
export const generateLeadsTemplate = () => {
  const templateData = [
    {
      'Nome *': 'João Silva',
      'Email': 'joao@email.com',
      'Telefone': '(11) 99999-9999',
      'Origem': 'WhatsApp',
      'Status': 'new',
      'Interesse': 'Móveis Planejados',
      'Faixa de Orçamento': 'R$ 10k - R$ 20k',
      'Notas': 'Cliente interessado em cozinha planejada'
    },
    {
      'Nome *': 'Maria Santos',
      'Email': 'maria@email.com',
      'Telefone': '(11) 88888-8888',
      'Origem': 'Google Ads',
      'Status': 'contacted',
      'Interesse': 'Quarto',
      'Faixa de Orçamento': 'R$ 5k - R$ 10k',
      'Notas': ''
    }
  ];

  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  
  // Ajustar largura das colunas
  const columnWidths = [
    { wch: 20 }, // Nome
    { wch: 25 }, // Email
    { wch: 18 }, // Telefone
    { wch: 15 }, // Origem
    { wch: 12 }, // Status
    { wch: 20 }, // Interesse
    { wch: 20 }, // Faixa de Orçamento
    { wch: 40 }, // Notas
  ];
  worksheet['!cols'] = columnWidths;

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');
  
  // Criar segunda aba com instruções
  const instructionsData = [
    ['INSTRUÇÕES DE IMPORTAÇÃO DE LEADS'],
    [''],
    ['CAMPOS OBRIGATÓRIOS:'],
    ['- Nome * (obrigatório)'],
    [''],
    ['CAMPOS OPCIONAIS:'],
    ['- Email'],
    ['- Telefone'],
    ['- Origem (ex: WhatsApp, Google Ads, Meta Ads, Landing Page)'],
    ['- Status (new, contacted, qualified, converted, lost) - padrão: new'],
    ['- Interesse (ex: Móveis Planejados, Quarto, Sala)'],
    ['- Faixa de Orçamento (ex: R$ 5k - R$ 10k)'],
    ['- Notas'],
    [''],
    ['VALORES VÁLIDOS PARA STATUS:'],
    ['- new (Novo)'],
    ['- contacted (Contatado)'],
    ['- qualified (Qualificado)'],
    ['- converted (Convertido)'],
    ['- lost (Perdido)'],
    [''],
    ['OBSERVAÇÕES:'],
    ['- A primeira linha deve conter os cabeçalhos das colunas'],
    ['- Campos vazios serão ignorados'],
    ['- O sistema validará cada linha e reportará erros se houver'],
  ];

  const instructionsSheet = XLSX.utils.aoa_to_sheet(instructionsData);
  const instructionsColWidths = [{ wch: 60 }];
  instructionsSheet['!cols'] = instructionsColWidths;
  XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instruções');

  // Download
  XLSX.writeFile(workbook, 'modelo_importacao_leads.xlsx');
};

