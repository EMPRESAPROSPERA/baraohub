/**
 * Componente DatePicker com calendário clicável
 * Substitui o MaskedInput para melhor UX em campos de data
 */

import * as React from "react"
import { format, parse, isValid } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
import { ptBR } from "date-fns/locale"
import { Matcher } from "react-day-picker"

import { cn } from "@/core/ui/utils"
import { Button } from "@/core/ui/library/button"
import { Calendar } from "@/core/ui/library/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/core/ui/library/popover"
import { MaskedInput } from "./masked-input"

interface DatePickerProps {
  date?: Date
  onDateChange: (date: Date | undefined) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  disabledDays?: Matcher | Matcher[]
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = "dd/mm/aaaa",
  disabled = false,
  className,
  disabledDays
}: DatePickerProps) {
  const [inputValue, setInputValue] = React.useState("")

  // Sync input value when date prop changes
  React.useEffect(() => {
    if (date) {
      setInputValue(format(date, "dd/MM/yyyy"))
    } else {
      setInputValue("")
    }
  }, [date])

  const handleInputChange = (value: string) => {
    setInputValue(value)
    
    // Attempt parse
    if (value.length === 10) {
      const parsedDate = parse(value, "dd/MM/yyyy", new Date())
      if (isValid(parsedDate)) {
        onDateChange(parsedDate)
      }
    } else if (value === "") {
        onDateChange(undefined)
    }
  }

  const handleCalendarSelect = (newDate: Date | undefined) => {
    onDateChange(newDate)
    // Input update handled by useEffect
  }

  return (
    <div className={cn(
        "group flex w-full items-center rounded-md border border-input bg-background transition-all duration-200 focus-within:border-primary/50",
        className
    )}>
      <MaskedInput
        mask="date"
        value={inputValue}
        onChange={handleInputChange}
        placeholder={placeholder}
        disabled={disabled}
        className="flex-1 h-9 border-0 bg-transparent shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:ring-transparent focus-visible:outline-none px-3"
      />

      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={"ghost"}
            className={cn(
              "h-9 w-10 px-0 rounded-none rounded-r-md transition-all duration-200 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:ring-transparent focus-visible:outline-none",
              "text-slate-500",
              "hover:bg-primary hover:text-white",
              "data-[state=open]:text-primary data-[state=open]:bg-primary/5",
              !date && "text-muted-foreground/60"
            )}
            disabled={disabled}
          >
            <CalendarIcon className={cn(
                "h-4 w-4 transition-colors",
                "group-hover/button:text-white"
            )} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            selected={date}
            onSelect={handleCalendarSelect}
            disabled={disabledDays}
            initialFocus
            className={cn("p-3 pointer-events-auto")}
            locale={ptBR}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}