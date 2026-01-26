import { useState, useEffect } from "react";
import { 
  Users, 
  Eye, 
  X, 
  Search, 
  ShieldAlert, 
  UserCog,
  ChevronUp,
  ChevronDown
} from "lucide-react";
import { Button } from "@/core/ui/library/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/library/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/core/ui/library/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { AccessLevel, ROLE_TO_LEVEL } from "@/core/modules/users/types/accessLevels";
import { supabase } from "@/core/lib/supabase";

export const ImpersonationControls = () => {
  const { isRealAdmin, setImpersonation, data } = useCompanyScope();
  
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("role");
  const [searchTerm, setSearchTerm] = useState("");
  const [userResults, setUserResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>("");

  // Only render for real admins
  if (!isRealAdmin) return null;

  const isImpersonating = data.isImpersonating;

  const handleSearchUsers = async () => {
    if (!searchTerm || searchTerm.length < 3) return;
    
    setIsSearching(true);
    try {
      // Simple search query - assuming core_profiles or similar is readable by admin
      // Using a direct query because we are admin
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select(`
           user_id, 
           full_name, 
           email, 
           role
        `)
        .or(`email.ilike.%${searchTerm}%,full_name.ilike.%${searchTerm}%`)
        .limit(5);

      if (error) throw error;
      setUserResults(data || []);
    } catch (err) {
      console.error("Search failed", err);
    } finally {
      setIsSearching(false);
    }
  };

  const roles = Object.keys(ROLE_TO_LEVEL);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <div className="pointer-events-auto">
        {/* Active Indicator (Always visible if impersonating) */}
        {isImpersonating && !isOpen && (
          <div className="bg-red-600 text-white px-6 py-2 rounded-t-xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom-5">
            <Eye className="w-5 h-5 animate-pulse" />
            <div className="flex flex-col">
               <span className="text-xs font-bold uppercase tracking-wider opacity-80">Modo Simulação Ativo</span>
               <span className="text-sm font-medium">
                  {data.role} 
                  {data.userId !== 'real-id' && localStorage.getItem('impersonatedUserId') ? ` (ID: ...${data.userId.substring(0,5)})` : ''}
               </span>
            </div>
            <Button 
                variant="secondary" 
                size="sm" 
                className="ml-2 h-8 bg-white/20 hover:bg-white/30 text-white border-0"
                onClick={() => setImpersonation('clear')}
            >
                Sair
            </Button>
            <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-white hover:bg-white/20"
                onClick={() => setIsOpen(true)}
            >
                <ChevronUp className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Toggle Button (Visible if admin and not open, and not impersonating) */}
        {!isImpersonating && !isOpen && (
           <Button 
             variant="outline" 
             size="sm"
             className="mb-0 rounded-b-none border-b-0 shadow-lg bg-background/80 backdrop-blur"
             onClick={() => setIsOpen(true)}
           >
             <UserCog className="w-4 h-4 mr-2 text-primary" />
             Simular Acesso
           </Button>
        )}

        {/* Main Control Panel */}
        {isOpen && (
            <Card className="w-[500px] mb-0 border-b-0 rounded-b-none shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.1)] animate-in slide-in-from-bottom-10">
                <CardHeader className="pb-3 pt-4 bg-muted/30">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base flex items-center gap-2">
                            <ShieldAlert className="w-5 h-5 text-orange-500" />
                            Controle de Impersonação
                        </CardTitle>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsOpen(false)}>
                            <ChevronDown className="w-4 h-4" />
                        </Button>
                    </div>
                    <CardDescription className="text-xs">
                        Visualize o sistema como outro usuário para validar permissões.
                    </CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <TabsList className="grid w-full grid-cols-2 mb-4">
                            <TabsTrigger value="role">Por Cargo (Role)</TabsTrigger>
                            <TabsTrigger value="user">Por Usuário</TabsTrigger>
                        </TabsList>
                        
                        {/* ROLE TAB */}
                        <TabsContent value="role" className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Selecionar Cargo</label>
                                <Select value={selectedRole} onValueChange={setSelectedRole}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Escolha um cargo..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {roles.map(role => (
                                            <SelectItem key={role} value={role}>
                                                {role.toUpperCase()}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button 
                                className="w-full" 
                                disabled={!selectedRole}
                                onClick={() => {
                                    setImpersonation('role', selectedRole);
                                    setIsOpen(false);
                                }}
                            >
                                <Eye className="w-4 h-4 mr-2" />
                                Visualizar como {selectedRole}
                            </Button>
                        </TabsContent>

                        {/* USER TAB */}
                        <TabsContent value="user" className="space-y-4">
                            <div className="flex gap-2">
                                <Input 
                                    placeholder="Buscar por email ou nome..." 
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSearchUsers()}
                                />
                                <Button 
                                    variant="secondary" 
                                    onClick={handleSearchUsers}
                                    disabled={isSearching}
                                >
                                    <Search className="w-4 h-4" />
                                </Button>
                            </div>

                            <div className="h-[150px] overflow-y-auto border rounded-md p-2 space-y-1 bg-muted/10">
                                {userResults.map(u => (
                                    <div 
                                        key={u.user_id} 
                                        className="p-2 hover:bg-muted rounded cursor-pointer flex items-center justify-between group"
                                        onClick={() => {
                                            if (confirm(`Simular acesso de ${u.full_name || u.email}?`)) {
                                                setImpersonation('user', u.user_id);
                                                setIsOpen(false);
                                            }
                                        }}
                                    >
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium">{u.full_name || 'Sem nome'}</span>
                                            <span className="text-xs text-muted-foreground">{u.email}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="text-[10px] h-5">{u.role}</Badge>
                                            <Button size="icon" variant="ghost" className="h-6 w-6 opacity-0 group-hover:opacity-100">
                                                <Eye className="w-4 h-4 text-primary" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {userResults.length === 0 && !isSearching && (
                                    <div className="text-center text-xs text-muted-foreground py-8">
                                        Digite algo para buscar usuários...
                                    </div>
                                )}
                            </div>
                        </TabsContent>
                    </Tabs>
                    
                    {isImpersonating && (
                        <div className="mt-4 pt-4 border-t">
                            <Button 
                                variant="destructive" 
                                className="w-full"
                                onClick={() => setImpersonation('clear')}
                            >
                                <X className="w-4 h-4 mr-2" />
                                Sair do Modo Simulação
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        )}
      </div>
    </div>
  );
}
