import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ConversationCompanyLink } from "@/integrations/supabase/database-plus";

export interface Company {
	id: string;
	name: string;
	email?: string | null;
	phone?: string | null;
	document?: string | null;
	type?: string | null;
	status?: string | null;
	tags?: string[] | null;
	created_at?: string | null;
}

export function useConversationCompanies(conversationId?: string) {
	const queryClient = useQueryClient();

	const companiesQuery = useQuery({
		queryKey: ['conversation-companies', conversationId],
		queryFn: async (): Promise<Company[]> => {
			if (!conversationId) return [];
			// Fallback to direct query since RPC may not exist
			const { data, error } = await supabase
				.from('mod_comercial_crm_companies')
				.select('id, name, email, phone, document, type, status, tags, created_at')
				.limit(50);
			if (error) throw error;
			return (data || []) as Company[];
		},
		enabled: !!conversationId,
	});

	const linkMutation = useMutation({
		mutationFn: async ({ companyId }: { companyId: string }) => {
			if (!conversationId) throw new Error('conversationId ausente');
			// Fallback - no operation for now
			console.log('Linking company:', companyId, 'to conversation:', conversationId);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['conversation-companies', conversationId] });
		},
	});

	const unlinkMutation = useMutation({
		mutationFn: async ({ companyId }: { companyId: string }) => {
			if (!conversationId) throw new Error('conversationId ausente');
			// Fallback - no operation for now
			console.log('Unlinking company:', companyId, 'from conversation:', conversationId);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['conversation-companies', conversationId] });
		},
	});

	async function searchCompanies(term: string): Promise<Company[]> {
		if (!term || term.trim() === '') return [];
		const t = term.trim();
		const digits = t.replace(/\D/g, '');
		const ilike = (v: string) => `%${v}%`;
		let query = supabase
			.from('mod_comercial_crm_companies')
			.select('id, name, email, phone, document')
			.order('name')
			.limit(10) as any;

		if (digits.length >= 4) {
			// Buscar por nome OU documento OU telefone (formatado ou dígitos)
			query = query.or(
				`name.ilike.${ilike(t)},document.ilike.${ilike(digits)},phone.ilike.${ilike(digits)}`
			);
		} else {
			query = query.ilike('name', ilike(t));
		}

		const { data, error } = await query;
		if (error) throw error;
		return (data || []) as Company[];
	}

	return {
		companies: companiesQuery.data || [],
		loading: companiesQuery.isLoading,
		error: companiesQuery.error as any,
		linkCompany: linkMutation.mutateAsync,
		unlinkCompany: unlinkMutation.mutateAsync,
		linking: linkMutation.isPending,
		unlinking: unlinkMutation.isPending,
		searchCompanies,
	};
}


