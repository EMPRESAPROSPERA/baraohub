import { useState } from 'react';
import { useUserCompany } from '@/hooks/useUserCompany';
import { useFixedExpenses } from '@/hooks/useFixedExpenses';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const EXPENSE_CATEGORIES = [
  'Aluguel',
  'Energia Elétrica',
  'Água',
  'Internet/Telefone',
  'Salários',
  'Encargos Trabalhistas',
  'Segurança',
  'Limpeza',
  'Manutenção',
  'Contador',
  'Seguros',
  'Depreciação',
  'Marketing Fixo',
  'Softwares/Sistemas',
  'Outros'
];

export const FixedExpensesManager = () => {
  const { data: userData } = useUserCompany();
  const { expenses, totalMonthlyExpenses, createExpense, updateExpense, deleteExpense, isLoading } = useFixedExpenses(userData?.companyId || '');
  
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    category: '',
    description: '',
    monthly_amount: ''
  });

  const handleAdd = () => {
    if (!userData?.companyId || !formData.category || !formData.description || !formData.monthly_amount) {
      return;
    }

    createExpense({
      company_id: userData.companyId,
      category: formData.category,
      description: formData.description,
      monthly_amount: parseFloat(formData.monthly_amount),
      is_active: true
    });

    setFormData({ category: '', description: '', monthly_amount: '' });
    setIsAdding(false);
  };

  const handleEdit = (expense: any) => {
    setEditingId(expense.id);
    setFormData({
      category: expense.category,
      description: expense.description,
      monthly_amount: expense.monthly_amount.toString()
    });
  };

  const handleUpdate = (id: string) => {
    updateExpense({
      id,
      category: formData.category,
      description: formData.description,
      monthly_amount: parseFloat(formData.monthly_amount)
    });
    setEditingId(null);
    setFormData({ category: '', description: '', monthly_amount: '' });
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ category: '', description: '', monthly_amount: '' });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <Alert>
        <AlertDescription>
          <strong>Despesas Fixas Mensais:</strong> São custos que não variam com o volume de vendas. 
          Registre aqui todos os custos fixos mensais da empresa para calcular o ponto de equilíbrio e 
          determinar quanto você precisa vender para cobrir todas as despesas.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Despesas Fixas Mensais</CardTitle>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Total Mensal</p>
              <p className="text-2xl font-bold text-primary">{formatCurrency(totalMonthlyExpenses)}</p>
            </div>
            {!isAdding && (
              <Button onClick={() => setIsAdding(true)} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Despesa
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Categoria</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead className="text-right">Valor Mensal</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isAdding && (
                <TableRow>
                  <TableCell>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Descrição detalhada"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.monthly_amount}
                      onChange={(e) => setFormData({ ...formData, monthly_amount: e.target.value })}
                      placeholder="0,00"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Button size="sm" onClick={handleAdd}>
                        <Save className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleCancel}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
              
              {expenses?.map((expense) => (
                <TableRow key={expense.id}>
                  {editingId === expense.id ? (
                    <>
                      <TableCell>
                        <Select
                          value={formData.category}
                          onValueChange={(value) => setFormData({ ...formData, category: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EXPENSE_CATEGORIES.map((cat) => (
                              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          value={formData.monthly_amount}
                          onChange={(e) => setFormData({ ...formData, monthly_amount: e.target.value })}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button size="sm" onClick={() => handleUpdate(expense.id)}>
                            <Save className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={handleCancel}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell className="font-medium">{expense.category}</TableCell>
                      <TableCell>{expense.description}</TableCell>
                      <TableCell className="text-right">{formatCurrency(expense.monthly_amount)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button size="sm" variant="ghost" onClick={() => handleEdit(expense)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => deleteExpense(expense.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </>
                  )}
                </TableRow>
              ))}
              
              {!isLoading && expenses?.length === 0 && !isAdding && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    Nenhuma despesa fixa cadastrada. Clique em "Adicionar Despesa" para começar.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
