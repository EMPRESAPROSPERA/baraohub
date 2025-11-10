import { useState } from "react";
import { Check, ChevronsUpDown, Users } from "lucide-react";
import { Button } from "@/core/ui/library/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/core/ui/library/command";
import { Badge } from "@/core/ui/library/badge";
import { cn } from "@/lib/utils";

export interface Participant {
  user_id: string;
  name: string;
  email: string;
  role: string;
}

interface ParticipantsPickerProps {
  participants: Participant[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  filterLideres?: boolean;
  placeholder?: string;
  disabled?: boolean;
}

export const ParticipantsPicker = ({
  participants,
  selectedIds,
  onSelectionChange,
  filterLideres = false,
  placeholder = "Selecionar participantes",
  disabled = false
}: ParticipantsPickerProps) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const isLider = (role: string) => {
    return ['admin_grupo', 'gerente_geral', 'gerente_rh', 'gerente_comercial', 
            'gerente_financeiro', 'gerente_marketing', 'gerente_producao', 
            'gerente_logistica'].includes(role);
  };

  const filteredParticipants = filterLideres 
    ? participants.filter(p => isLider(p.role))
    : participants;

  const selectedParticipants = filteredParticipants.filter(p => 
    selectedIds.includes(p.user_id)
  );

  const handleToggle = (userId: string) => {
    const newSelection = selectedIds.includes(userId)
      ? selectedIds.filter(id => id !== userId)
      : [...selectedIds, userId];
    onSelectionChange(newSelection);
  };

  const handleRemove = (userId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectionChange(selectedIds.filter(id => id !== userId));
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={disabled}
          >
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="text-muted-foreground">
                {selectedIds.length > 0 
                  ? `${selectedIds.length} selecionado(s)` 
                  : placeholder
                }
              </span>
            </div>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command>
            <CommandInput 
              placeholder="Buscar participante..." 
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
            <CommandList>
              <CommandEmpty>Nenhum participante encontrado.</CommandEmpty>
              <CommandGroup>
                {filteredParticipants.map((participant) => (
                  <CommandItem
                    key={participant.user_id}
                    value={`${participant.name} ${participant.email}`}
                    onSelect={() => handleToggle(participant.user_id)}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        selectedIds.includes(participant.user_id) 
                          ? "opacity-100" 
                          : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col">
                      <span className="font-medium">{participant.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {participant.email}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected participants badges */}
      {selectedParticipants.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedParticipants.map((participant) => (
            <Badge
              key={participant.user_id}
              variant="secondary"
              className="gap-1 pr-1"
            >
              {participant.name}
              <button
                type="button"
                onClick={(e) => handleRemove(participant.user_id, e)}
                className="ml-1 rounded-sm hover:bg-muted p-0.5"
              >
                <span className="sr-only">Remover</span>
                <span className="h-3 w-3 flex items-center justify-center">×</span>
              </button>
            </Badge>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        {selectedIds.length} participante(s) selecionado(s)
      </p>
    </div>
  );
};
