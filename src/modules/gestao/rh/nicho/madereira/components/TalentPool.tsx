import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/core/ui/library/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Calendar, Mail, Phone, Search, Star, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CandidateForm } from "./CandidateForm";
import { CandidateDetails } from "./CandidateDetails";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

type Candidate = {
  id: string;
  name: string;
  email: string;
  phone: string;
  position_applied: string;
  experience_years: number;
  classification: string;
  classification_score: number;
  status: string;
  created_at: string;
  skills: unknown;
};

export const TalentPool = () => {
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterClass, setFilterClass] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  const { data: candidates = [], refetch } = useQuery({
    queryKey: ['candidates', companyId, searchTerm, filterClass, filterStatus],
    queryFn: async () => {
      if (!companyId) return [];
      
      console.log('[TalentPool] 🔍 Buscando candidatos para company:', companyId);

      // ✅ CORRIGIDO: candidates usa company_id (não hub_company_id)
      let query = supabase
        .from('mod_rh_candidatos')
        .select('*')
        .eq('company_id', companyId)
        .order('classification_score', { ascending: false});

      if (searchTerm) {
        query = query.or(`name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,position_applied.ilike.%${searchTerm}%`);
      }

      if (filterClass !== 'all') {
        query = query.eq('classification', filterClass);
      }

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });

  const getClassificationBadge = (classification: string, score: number) => {
    const variants = {
      A: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      B: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      C: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      D: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
    };

    return (
      <Badge className={variants[classification as keyof typeof variants] || variants.C}>
        {classification} ({score})
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      novo: "bg-muted/50 dark:bg-muted/30 text-foreground dark:text-foreground dark:bg-gray-800 dark:text-gray-200",
      em_processo: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      contratado: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      rejeitado: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
    };

    const labels = {
      novo: "Novo",
      em_processo: "Em Processo",
      contratado: "Contratado",
      rejeitado: "Rejeitado"
    };

    return (
      <Badge className={variants[status as keyof typeof variants] || variants.novo}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    );
  };

  if (showForm) {
    return (
      <CandidateForm
        onSuccess={() => {
          setShowForm(false);
          refetch();
        }}
        onCancel={() => setShowForm(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Banco de Talentos</h2>
        </div>
        <Button onClick={() => setShowForm(true)}>
          Cadastrar Candidato
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <Input
                placeholder="Buscar candidatos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64"
              />
            </div>
            <div className="flex gap-2">
              <Select value={filterClass} onValueChange={setFilterClass}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Classes</SelectItem>
                  <SelectItem value="A">Classe A</SelectItem>
                  <SelectItem value="B">Classe B</SelectItem>
                  <SelectItem value="C">Classe C</SelectItem>
                  <SelectItem value="D">Classe D</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="novo">Novo</SelectItem>
                  <SelectItem value="em_processo">Em Processo</SelectItem>
                  <SelectItem value="contratado">Contratado</SelectItem>
                  <SelectItem value="rejeitado">Rejeitado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Vaga</TableHead>
                <TableHead>Experiência</TableHead>
                <TableHead>Classificação</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Nenhum candidato encontrado
                  </TableCell>
                </TableRow>
              ) : (
                candidates.map((candidate: Candidate) => (
                  <TableRow key={candidate.id}>
                    <TableCell className="font-medium">
                      <div>
                        <div>{candidate.name}</div>
                        {candidate.skills && candidate.skills.length > 0 && (
                          <div className="flex gap-1 mt-1">
                            {candidate.skills.slice(0, 2).map((skill, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                            {candidate.skills.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{candidate.skills.length - 2}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{candidate.position_applied}</TableCell>
                    <TableCell>{candidate.experience_years} anos</TableCell>
                    <TableCell>
                      {getClassificationBadge(candidate.classification, candidate.classification_score)}
                    </TableCell>
                    <TableCell>{getStatusBadge(candidate.status)}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1 text-sm">
                          <Mail className="h-3 w-3" />
                          {candidate.email}
                        </div>
                        {candidate.phone && (
                          <div className="flex items-center gap-1 text-sm">
                            <Phone className="h-3 w-3" />
                            {candidate.phone}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Calendar className="h-3 w-3" />
                        {new Date(candidate.created_at).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedCandidate(candidate);
                            setIsDetailsOpen(true);
                          }}
                        >
                          Ver Detalhes
                        </Button>
                        <Button 
                          variant="default" 
                          size="sm"
                          onClick={() => {
                            setSelectedCandidate(candidate);
                            setIsDetailsOpen(true);
                          }}
                        >
                          <Star className="w-3 h-3 mr-1" />
                          Avaliar
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <CandidateDetails
        candidate={selectedCandidate}
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedCandidate(null);
        }}
      />
    </div>
  );
};