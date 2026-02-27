import React, { useEffect, useState } from 'react';
import { LogicBuilderCanvas } from '../../../../../core/modules/logic-builder/LogicBuilderCanvas';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { toast } from 'sonner';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export const LogicBuilderPage: React.FC = () => {
    const [workflowId, setWorkflowId] = useState<string | null>(null);
    const [name, setName] = useState('Novo Fluxo');
    const [logicData, setLogicData] = useState<unknown>({});

    const handleSave = async () => {
        if (!name) return toast.error("Nome é obrigatório");

        const payload = {
            name,
            logic_json: logicData,
            updated_at: new Date()
        };

        let error;
        if (workflowId) {
             const res = await supabase.schema('core').from('automation_workflows').update(payload).eq('id', workflowId);
             error = res.error;
        } else {
             const res = await supabase.schema('core').from('automation_workflows').insert([payload]).select().single();
             if (res.data) setWorkflowId(res.data.id);
             error = res.error;
        }

        if (error) {
            toast.error("Erro ao salvar fluxo");
            console.error(error);
        } else {
            toast.success("Fluxo salvo com sucesso!");
        }
    };

    return (
        <div className="flex flex-col h-screen">
            <header className="h-16 border-b flex items-center justify-between px-4 bg-white">
                <div className="flex items-center gap-4">
                    <h1 className="font-bold text-lg">Logic Builder</h1>
                    <Input 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        className="w-64" 
                        placeholder="Nome do Fluxo"
                    />
                </div>
                <div className="flex gap-2">
                    <Button variant="outline">Cancelar</Button>
                    <Button onClick={handleSave}>Salvar Fluxo</Button>
                </div>
            </header>
            <div className="flex-1 bg-gray-50 p-4">
                <LogicBuilderCanvas 
                    initialData={logicData} 
                    onChange={setLogicData} 
                />
            </div>
        </div>
    );
};
