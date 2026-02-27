import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

interface SelectWorkflowDropdownProps {
  value?: string;
  onChange: (value: string) => void;
}

export const SelectWorkflowDropdown: React.FC<SelectWorkflowDropdownProps> = ({ value, onChange }) => {
  const [workflows, setWorkflows] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWorkflows = async () => {
      try {
        const { data, error } = await supabase
          .schema('core')
          .from('automation_workflows')
          .select('id, name');
        
        if (error) throw error;
        setWorkflows(data || []);
      } catch (err) {
        console.error('Failed to load workflows', err);
      } finally {
        setLoading(false);
      }
    };

    fetchWorkflows();
  }, []);

  return (
    <div className="w-full">
        <label className="text-xs font-semibold mb-1 block text-gray-500">Fluxo Vinculado</label>
        <Select value={value} onValueChange={onChange} disabled={loading}>
        <SelectTrigger className="w-full">
            <SelectValue placeholder={loading ? "Carregando..." : "Selecione um fluxo"} />
        </SelectTrigger>
        <SelectContent>
            {workflows.map((wf) => (
            <SelectItem key={wf.id} value={wf.id}>
                {wf.name}
            </SelectItem>
            ))}
        </SelectContent>
        </Select>
    </div>
  );
};
