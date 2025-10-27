import React from 'react';
import { Building2, Factory, Globe2, Network, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Skeleton } from '@/core/ui/library/skeleton';
import { useHubOrganization, useHubScopeSets } from '../hooks/useHubOrganization';

function ScopeSetList({ groupId }: { groupId?: string }) {
  const { data: scopeSets, isLoading } = useHubScopeSets(groupId);

  if (!groupId) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (!scopeSets || scopeSets.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nenhum conjunto de escopo encontrado. Crie um novo conjunto para controlar o compartilhamento de dados.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {scopeSets.map((set) => (
        <div
          key={set.id}
          className="flex items-center justify-between rounded-lg border border-border/60 bg-card/70 px-4 py-3"
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{set.name}</span>
              {set.is_default && <Badge variant="secondary">Padrão</Badge>}
            </div>
            <p className="text-xs text-muted-foreground">
              Código: {set.code || '—'} • Tipo: {set.scope_kind}
            </p>
          </div>
          {set.allow_hybrid && <Badge variant="outline">Permite híbrido</Badge>}
        </div>
      ))}
    </div>
  );
}

const CompanyManagementPage: React.FC = () => {
  const { data: orgGroups, isLoading } = useHubOrganization();
  const activeGroup = orgGroups?.[0];
  const companies = activeGroup?.hub_companies || [];
  const units = companies.flatMap((company) => company.hub_business_units || []);

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/10 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-emerald-100/60 via-background to-emerald-200/40 dark:from-emerald-500/10 dark:via-background dark:to-emerald-600/10">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-emerald-600 to-sky-600 bg-clip-text text-transparent">
              Gestão de Empresas e Escopos
            </h1>
            <p className="text-sm text-muted-foreground">
              Configure grupos, empresas, unidades operacionais e conjuntos de escopo para habilitar o multi-tenant.
            </p>
          </div>
          <Button variant="outline" className="gap-2" disabled>
            <Plus className="h-4 w-4" />
            Nova Empresa
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-auto p-6 space-y-6">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="border border-border/50">
                <CardContent className="p-6">
                  <Skeleton className="h-5 w-1/2 mb-4" />
                  <Skeleton className="h-3 w-full mb-2" />
                  <Skeleton className="h-3 w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Globe2 className="h-4 w-4 text-emerald-500" />
                    Grupo Econômico
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {activeGroup ? (
                    <>
                      <div className="text-2xl font-bold">{activeGroup.name}</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Código: {activeGroup.code} • Status: {activeGroup.status}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Nenhum grupo cadastrado. Use os seeds ou cadastre manualmente.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-sky-500" />
                    Empresas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{companies.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Empresas cadastradas no grupo
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Factory className="h-4 w-4 text-amber-500" />
                    Unidades
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{units.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Unidades operacionais vinculadas às empresas
                  </p>
                </CardContent>
              </Card>
            </div>

            {companies.length > 0 && (
              <Card className="border border-border/60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Building2 className="h-4 w-4 text-sky-500" />
                    Estrutura de Empresas
                  </CardTitle>
                  <CardDescription>
                    Visualize as empresas irmãs do grupo e suas unidades operacionais cadastradas.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {companies.map((company) => (
                    <div key={company.id} className="border border-border/60 rounded-xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold">{company.trade_name || company.legal_name}</div>
                          <p className="text-xs text-muted-foreground">
                            Código: {company.code} • Tipo: {company.company_type} • Status: {company.status}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{(company.hub_business_units || []).length} unidades</Badge>
                          <Badge variant="secondary">Escopo: empresa</Badge>
                        </div>
                      </div>

                      {company.hub_business_units && company.hub_business_units.length > 0 ? (
                        <div className="mt-3 grid gap-2 md:grid-cols-2">
                          {company.hub_business_units.map((unit) => (
                            <div key={unit.id} className="rounded-lg border border-border/40 bg-muted/40 px-3 py-2">
                              <div className="text-xs font-medium">{unit.name}</div>
                              <p className="text-[11px] text-muted-foreground">
                                Código: {unit.code} • Status: {unit.status}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-3 text-xs text-muted-foreground">
                          Nenhuma unidade cadastrada para esta empresa.
                        </p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card className="border border-border/60">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Network className="h-4 w-4 text-purple-500" />
                  Conjuntos de Escopo
                </CardTitle>
                <CardDescription>
                  Controle quais empresas ou unidades têm acesso compartilhado às funcionalidades dos módulos.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScopeSetList groupId={activeGroup?.id} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default CompanyManagementPage;

