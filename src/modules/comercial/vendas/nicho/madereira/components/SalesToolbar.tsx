import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Plus, Search, Filter, Calendar as CalendarIcon, Download } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/library/popover";
import { Calendar } from "@/core/ui/library/calendar";
import { cn } from "@/core/ui/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface SalesToolbarProps {
    onSearch?: (term: string) => void;
    onAdd?: () => void;
    onFilter?: () => void;
    date?: Date;
    setDate?: (date: Date | undefined) => void;
}

export function SalesToolbar({ onSearch, onAdd, onFilter, date, setDate }: SalesToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-2 w-full sm:w-auto flex-1 max-w-lg">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por cliente, documento ou ID..." 
            className="pl-8 h-9" 
            onChange={(e) => onSearch?.(e.target.value)} 
          />
        </div>
        
         <Popover>
          <PopoverTrigger asChild>
            <Button
              variant={"outline"}
              className={cn(
                "w-[240px] justify-start text-left font-normal h-9 hidden md:flex",
                !date && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {date ? format(date, "PPP", { locale: ptBR }) : <span>Filtrar por data</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        <Button variant="outline" size="icon" className="h-9 w-9" onClick={onFilter}>
           <Filter className="h-4 w-4" />
        </Button>
      </div>
      
      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
         <Button variant="outline" size="sm" className="h-9">
            <Download className="mr-2 h-4 w-4" />
            Exportar
         </Button>
         <Button onClick={onAdd} className="h-9 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white shadow-md transition-all duration-300">
            <Plus className="mr-2 h-4 w-4" />
            Novo Orçamento
         </Button>
      </div>
    </div>
  )
}
