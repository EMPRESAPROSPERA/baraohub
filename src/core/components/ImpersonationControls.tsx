import { useEffect, useState } from "react";
import { 
  CheckCircle2, 
  Eye, 
  Search, 
  ShieldAlert,
  User,
  UserCog,
  Users,
  X
} from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/core/ui/library/popover";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/core/ui/library/tabs";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/core/ui/library/command";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useImpersonationPreference } from "@/core/hooks/useImpersonationPreference";
import { ROLE_TO_LEVEL } from "@/core/modules/users/types/accessLevels";
import { supabase } from "@/core/lib/supabase";
import { cn } from "@/core/ui/utils";

export const ImpersonationControls = () => {
  const { isRealSuperAdmin, setImpersonation, data } = useCompanyScope();
  const { isImpersonationEnabled } = useImpersonationPreference();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("user");
  const [userResults, setUserResults] = useState<unknown[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Toggle with keyboard shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "j" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  // Fetch users when dialog opens and tab is user
  useEffect(() => {
    if (open && activeTab === 'user') {
      handleSearchUsers("");
    }
  }, [open, activeTab, data.companyId]);

  if (!isRealSuperAdmin || !isImpersonationEnabled) return null;

  const isImpersonating = data.isImpersonating;
  const roles = Object.keys(ROLE_TO_LEVEL);

  const handleSearchUsers = async (term: string) => {
    setIsSearching(true);
    try {
      let query = supabase
        .from('vw_core_profiles')
        .select('user_id, first_name, last_name, email, role, company_id')
        .limit(10);

      if (term && term.length >= 2) {
         query = query.or(`email.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`);
      }

      if (data.companyId) {
        query = query.eq('company_id', data.companyId);
      }

      const { data: results, error } = await query;
      if (error) throw error;
      setUserResults(results || []);
    } catch (err) {
      console.error("Search failed", err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2">
        {/* Active State Indicator */}
        {isImpersonating && (
          <div className="pointer-events-auto bg-destructive/90 text-destructive-foreground backdrop-blur-md px-4 py-2 rounded-full shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 border border-white/20 mb-2">
            <Eye className="w-4 h-4 animate-pulse" />
            <div className="flex flex-col text-xs">
               <span className="font-bold uppercase tracking-widest opacity-90">Simulando</span>
               <span className="font-medium max-w-[150px] truncate">
                  {data.role} 
                  {data.userId !== 'real-id' && localStorage.getItem('impersonatedUserId') ? ` • Usuário` : ''}
               </span>
            </div>
            <div className="h-4 w-px bg-white/20 mx-1" />
            <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6 rounded-full hover:bg-white/20 text-white"
                onClick={() => setImpersonation('clear')}
            >
                <X className="w-3 h-3" />
            </Button>
          </div>
        )}

        {/* Popover Interface */}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <div className="pointer-events-auto flex items-center gap-1 p-1 bg-background/80 backdrop-blur-xl border border-border/50 shadow-2xl rounded-full transition-all hover:scale-105 active:scale-95 group cursor-pointer">
                <Button
                  variant="ghost"
                  size="sm"
                  className="rounded-full px-4 h-9 gap-2 font-medium text-muted-foreground hover:text-foreground hover:bg-white/10"
                >
                  <UserCog className="w-4 h-4" />
                  <span>Impersonar</span>
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px] tracking-widest font-mono text-muted-foreground bg-muted/50">
                     ⌘J
                  </Badge>
                </Button>
            </div>
          </PopoverTrigger>
          <PopoverContent side="top" className="w-[450px] p-0 overflow-hidden bg-background/80 backdrop-blur-xl border-border/50 shadow-2xl" align="center" sideOffset={12}>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <div className="p-2 border-b border-white/10 bg-muted/20">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="user">Por Usuário</TabsTrigger>
                        <TabsTrigger value="role">Por Cargo</TabsTrigger>
                    </TabsList>
                  </div>

                  <TabsContent value="user" className="mt-0">
                      <Command className="bg-transparent">
                        <CommandInput 
                            placeholder="Buscar usuário por nome ou email..." 
                            onValueChange={(val) => handleSearchUsers(val)}
                        />
                        <CommandList className="max-h-[300px]">
                          <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                          
                          <CommandGroup heading="Usuários Encontrados">
                            {userResults.map((user) => (
                              <CommandItem
                                key={user.user_id}
                                value={user.first_name ? `${user.first_name} ${user.last_name || ''} ${user.email}` : user.email}
                                onSelect={() => {
                                  setImpersonation("user", user.user_id);
                                  setOpen(false);
                                }}
                              >
                                <div className="flex items-center gap-3 w-full">
                                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-xs">
                                        {user.first_name ? user.first_name[0] : <User className="w-4 h-4" />}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-medium text-sm">
                                            {user.first_name ? `${user.first_name} ${user.last_name || ''}` : 'Sem Nome'}
                                        </span>
                                        <span className="text-xs text-muted-foreground">{user.email}</span>
                                    </div>
                                </div>
                                <Badge variant="outline" className="ml-auto text-[10px] h-5 opacity-70">
                                    {user.role}
                                </Badge>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                  </TabsContent>

                  <TabsContent value="role" className="mt-0">
                      <Command className="bg-transparent">
                        <CommandInput placeholder="Filtrar cargos..." />
                        <CommandList className="max-h-[300px]">
                            <CommandEmpty>Nenhum cargo encontrado.</CommandEmpty>
                            <CommandGroup heading="Cargos Disponíveis">
                                {roles.map((role) => (
                                <CommandItem
                                    key={role}
                                    value={role}
                                    onSelect={() => {
                                    setImpersonation("role", role);
                                    setOpen(false);
                                    }}
                                >
                                    <ShieldAlert className={cn("mr-2 h-4 w-4", role === 'master' ? 'text-purple-500' : 'text-blue-500')} />
                                    <span className="capitalize">{role}</span>
                                    {data.role === role && !data.userId && (
                                        <CheckCircle2 className="ml-auto h-4 w-4 text-green-500" />
                                    )}
                                </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                      </Command>
                  </TabsContent>
              </Tabs>
              
              {/* Footer Actions */}
              {isImpersonating && (
                 <div className="p-2 border-t border-white/10 bg-muted/20">
                     <Button 
                        variant="ghost" 
                        size="sm" 
                        className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => {
                            setImpersonation('clear');
                            setOpen(false);
                        }}
                     >
                        <X className="w-4 h-4 mr-2" />
                        Sair do Modo Simulação
                     </Button>
                 </div>
              )}
          </PopoverContent>
        </Popover>
      </div>
  );
};
