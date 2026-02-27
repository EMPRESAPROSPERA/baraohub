import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { Button } from "@/core/ui/library/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { 
  Archive, 
  ArrowLeft, 
  Briefcase, 
  Building, 
  Calendar, 
  DollarSign, 
  Edit, 
  FileText,
  Mail,
  MapPin,
  Phone,
  Trash2,
  User
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { EmployeeHistoryList } from './EmployeeHistoryList';

interface EmployeeDetailsProps {
  employee: unknown;
  onEdit: () => void;
  onDelete: () => void;
  onArchive: () => void;
  onBack: () => void;
}

export const EmployeeDetails = ({ 
  employee, 
  onEdit, 
  onDelete, 
  onArchive,
  onBack 
}: EmployeeDetailsProps) => {
  const formatDate = (date: string | null) => {
    if (!date) return '-';
    try {
      // Se está no formato YYYY-MM-DD (sem hora), parsear como local para evitar fuso horário
      if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const [year, month, day] = date.split('-');
        // Criar data local (não UTC) para evitar problemas de fuso horário
        const localDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        return format(localDate, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
      }
      // Para timestamps com hora, usar normalmente
      return format(new Date(date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    } catch {
      return '-';
    }
  };

  const formatCurrency = (value: number | null) => {
    if (!value) return '-';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Editar
          </Button>
          <Button variant="outline" size="sm" onClick={onArchive}>
            <Archive className="h-4 w-4 mr-2" />
            {employee.is_archived ? 'Desarquivar' : 'Arquivar'}
          </Button>
          <Button variant="destructive" size="sm" onClick={onDelete}>
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl">{employee.name}</CardTitle>
              <CardDescription>{employee.position || 'Cargo não definido'}</CardDescription>
            </div>
            <Badge variant={employee.is_archived ? "secondary" : "default"}>
              {employee.is_archived ? 'Arquivado' : 'Ativo'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="dados" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="dados">Dados do Funcionário</TabsTrigger>
              <TabsTrigger value="historico">
                <FileText className="h-4 w-4 mr-2" />
                Histórico
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="dados" className="space-y-6 mt-6">
              {/* Informações de Contato */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Informações de Contato</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">E-mail</p>
                      <p className="font-medium">{employee.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Telefone</p>
                      <p className="font-medium">{employee.phone || '-'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Informações Pessoais */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Informações Pessoais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">CPF</p>
                      <p className="font-medium">{employee.cpf || '-'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Data de Nascimento</p>
                      <p className="font-medium">{formatDate(employee.birth_date)}</p>
                    </div>
                  </div>
                </div>
                {employee.address && (
                  <div className="flex items-start gap-3 mt-4">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                    <div>
                      <p className="text-sm text-muted-foreground">Endereço</p>
                      <p className="font-medium">{employee.address}</p>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Informações Profissionais */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Informações Profissionais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Cargo</p>
                      <p className="font-medium">{employee.position || '-'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Building className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Departamento</p>
                      <p className="font-medium">{employee.department || '-'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Data de Admissão</p>
                      <p className="font-medium">{formatDate(employee.hire_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Salário</p>
                      <p className="font-medium">{formatCurrency(employee.salary)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="historico" className="mt-6">
              <EmployeeHistoryList 
                employeeId={employee.id} 
                companyId={employee.hub_company_id} 
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
