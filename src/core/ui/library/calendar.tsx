import * as React from 'react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { CaptionProps, DateFormatter, DayPicker, Locale, Matcher, useNavigation } from 'react-day-picker';
import { ptBR } from 'date-fns/locale';
import { format, isValid, parse, setMonth, setYear } from 'date-fns';

import { cn } from '@/core/ui/utils';
import { Button, buttonVariants } from '@/core/ui/library/button';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/core/ui/library/popover";
import { MaskedInput } from '@/core/ui/library/masked-input';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

// Context for sharing state between Calendar and CustomCaption
interface CalendarContextValue {
  isYearHovered: boolean;
  setIsYearHovered: (v: boolean) => void;
  isFocused: boolean;
  setIsFocused: (v: boolean) => void;
  isMonthHovered: boolean;
  setIsMonthHovered: (v: boolean) => void;
  isYearOpen: boolean;
  setIsYearOpen: (v: boolean) => void;
  isMonthOpen: boolean;
  setIsMonthOpen: (v: boolean) => void;
  isArrowHovered: boolean;
  setIsArrowHovered: (v: boolean) => void;
  isArrowActive: boolean;
  setIsArrowActive: (v: boolean) => void;
}

const CalendarContext = createContext<CalendarContextValue | null>(null);

const CustomCaption = ({ displayMonth }: CaptionProps) => {
  const context = useContext(CalendarContext);
  if (!context) throw new Error("CustomCaption must be used within CalendarContext");

  const { 
      isYearOpen, setIsYearOpen, 
      isMonthOpen, setIsMonthOpen,
      setIsFocused, 
      setIsYearHovered, 
      setIsMonthHovered,
      setIsArrowHovered,
      setIsArrowActive,
      isYearHovered,
      isFocused,
      isMonthHovered,
      isArrowHovered,
      isArrowActive
  } = context;

  const { goToMonth, nextMonth, previousMonth } = useNavigation();
  
  // Year Selector Logic
  const [tempYear, setTempYear] = useState<string | null>(null);

  // Initialize tempYear when opening
  useEffect(() => {
      if (isYearOpen) {
          setTempYear(displayMonth.getFullYear().toString());
      }
  }, [isYearOpen, displayMonth]);


  // Effect to clear hovers when closed
  useEffect(() => {
      if (!isYearOpen && !isMonthOpen) {
          setIsFocused(false);
      }
  }, [isYearOpen, isMonthOpen, setIsFocused]);


  const handleYearSelect = (val: string) => {
      const newYear = parseInt(val, 10);
      const newDate = setYear(displayMonth, newYear);
      goToMonth(newDate);
      setIsYearOpen(false);
  };

  const handleMonthSelect = (monthIndex: number) => {
      const newDate = setMonth(displayMonth, monthIndex);
      goToMonth(newDate);
      setIsMonthOpen(false);
  };

  // Scroll Logic for Years
  const handleYearChange = (amount: number) => {
      if (!tempYear) return;
      const currentVal = parseInt(tempYear, 10);
      const newVal = currentVal + amount;
      if (newVal >= 1900 && newVal <= 2100) {
          setTempYear(newVal.toString());
      }
  };

  const confirmYear = () => {
      if (tempYear) handleYearSelect(tempYear);
      else setIsYearOpen(false);
  };

  // Styles & States
  const yearIsActive = isFocused || isYearOpen || isYearHovered || (isArrowHovered && isArrowActive);
  const monthIsActive = isMonthOpen || isMonthHovered;

  // Show "Connected" look: hovered (year or ACTIVE arrow), open, or focused
  const showActiveYear = (isYearHovered || (isArrowHovered && isArrowActive) || isYearOpen) && !isFocused;
  
  // Arrow icon is visible if: Active Year state, Focused, or directly hovered (ACTIVE only)
  const showArrowYear = showActiveYear || isFocused || (isArrowHovered && isArrowActive);
  
  // Year Background
  const activeBgClass = isYearOpen 
    ? "bg-primary" 
    : showActiveYear 
        ? "bg-primary/20" 
        : "bg-transparent";

  const activeTextClass = isYearOpen ? "text-primary-foreground" : "text-primary";
  
  // Arrow Background
  const arrowBgClass = isYearOpen 
      ? "bg-primary text-primary-foreground" 
      : (isArrowHovered && isArrowActive)
          ? "bg-primary/40 text-primary"
          : activeBgClass;

  const arrowTextClass = isYearOpen ? "text-primary-foreground" : activeTextClass;

  // --- Strict Granular Border Logic (Style-Based) ---
  const primaryColor = "hsl(var(--primary))";
  const transparentColor = "transparent";

  const getBorderColor = (isActive: boolean, isTransparent: boolean) => 
      isActive ? (isTransparent ? transparentColor : primaryColor) : transparentColor;

  // 1. Year Selector (Left Block)
  const yearStyle = {
      borderLeftColor: getBorderColor(yearIsActive, showActiveYear),
      borderTopColor: getBorderColor(yearIsActive, showActiveYear),
      borderBottomColor: getBorderColor(yearIsActive, showActiveYear),
      borderRightColor: transparentColor,
  };

  // 2. Arrow Selector (Right-Top Block)
  // Arrow Left: Divider to Year. Focus = Transparent (User Request).
  const arrowLeftColor = isFocused ? transparentColor : getBorderColor(yearIsActive, showActiveYear);
  
  const arrowStyle = {
      borderTopColor: getBorderColor(yearIsActive, showActiveYear),
      borderRightColor: getBorderColor(yearIsActive, showActiveYear),
      borderBottomColor: getBorderColor(yearIsActive, showActiveYear),
      borderLeftColor: arrowLeftColor
  };

  // 3. Month Selector (Right-Bottom Block)
  // Month Left: Divider to Year. Focus = Solid.
  // Hover = Transparent to blend.
  const monthLeftColor = isFocused ? primaryColor : getBorderColor(monthIsActive || yearIsActive, showActiveYear || monthIsActive);
  
  // Month Right & Bottom: Active/Hover = Transparent (Blend).
  const monthRightColor = isFocused ? transparentColor : getBorderColor(monthIsActive, true);
  const monthBottomColor = isFocused ? transparentColor : getBorderColor(monthIsActive, true);

  const monthStyle = {
      borderLeftColor: monthLeftColor,
      borderRightColor: monthRightColor,
      borderBottomColor: monthBottomColor,
      borderTopColor: transparentColor 
  };


  // Month Scroll Logic
  const scrollRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

   useEffect(() => {
      if (isMonthOpen && selectedRef.current) {
          setTimeout(() => {
              selectedRef.current?.scrollIntoView({ block: "center", behavior: "instant" });
          }, 50);
      }
      return () => stopScroll();
  }, [isMonthOpen]);

  const scroll = (amount: number) => {
      if (scrollRef.current) {
          scrollRef.current.scrollBy({ top: amount, behavior: 'auto' });
      }
  };

  const startScroll = (amount: number) => {
      scroll(amount);
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => scroll(amount), 50);
  };
  const stopScroll = () => {
      if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
      }
  };

  const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setMonth(i);
      return format(d, 'MMM', { locale: ptBR });
  });

  return (
      <div className="flex pt-1 relative items-center justify-between px-0 gap-1 w-full border-b border-primary/10 pb-2 mb-2">
          {/* Header / Selectors Area */}
          <div className="relative h-12 w-[120px]" onMouseLeave={() => setIsArrowActive(false)}>
              
              <Popover open={isYearOpen} onOpenChange={setIsYearOpen} modal={false}>
                  
                  <div className="flex flex-row w-full h-full"> 
                      
                      {/* Left Column: Year Selector */}
                      <PopoverAnchor asChild>
                           <div 
                                data-calendar-header="true"
                                className={cn(
                                    "h-full w-[80px] z-10 rounded-l-lg transition-colors duration-200 flex items-center justify-center focus-within:ring-0", 
                                    "border border-r-0", 
                                    activeBgClass, activeTextClass 
                                )}
                                style={yearStyle} 
                                onMouseEnter={() => {
                                    setIsYearHovered(true);
                                    setIsArrowActive(true); 
                                }}
                                onMouseLeave={() => setIsYearHovered(false)}
                            >
                                <input 
                                    className={cn(
                                        "h-full w-full bg-transparent border-none p-0 text-3xl font-bold focus:ring-0 focus:outline-none text-center cursor-text placeholder:text-inherit",
                                        activeTextClass
                                    )}
                                    value={isYearOpen ? (tempYear || displayMonth.getFullYear()) : displayMonth.getFullYear()}
                                    onFocus={() => setIsFocused(true)}
                                    onBlur={() => setIsFocused(false)}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                                        if (val.length === 4) {
                                            const num = parseInt(val, 10);
                                            if (num >= 1900 && num <= 2100) handleYearSelect(val);
                                        } else {
                                            setTempYear(val);
                                        }
                                    }}
                                />
                            </div>
                      </PopoverAnchor>
                      
                      {/* Right Column: Arrow + Month */}
                      <div className="flex flex-col w-[40px] h-full">
                          {/* Arrow Trigger */}
                          <PopoverTrigger asChild>
                               <div 
                                    data-calendar-header="true"
                                    className={cn(
                                        "h-6 w-full z-10 flex items-center justify-center cursor-pointer transition-colors duration-200 rounded-tr-lg",
                                        arrowBgClass, 
                                        arrowTextClass,
                                        "border", 
                                        !isArrowActive && "pointer-events-none" 
                                    )}
                                    style={arrowStyle} 
                                    onMouseEnter={() => isArrowActive && setIsArrowHovered(true)}
                                    onMouseLeave={() => setIsArrowHovered(false)}
                                >
                                    <ChevronDown className={cn("h-4 w-4 transition-opacity duration-200", showArrowYear ? "opacity-100" : "opacity-0")} />
                                </div>
                          </PopoverTrigger>

                          {/* Month Selector */}
                          <Popover open={isMonthOpen} onOpenChange={setIsMonthOpen} modal={false}>
                              <PopoverTrigger asChild>
                                  <button
                                      data-calendar-header="true"
                                      onMouseEnter={() => setIsMonthHovered(true)}
                                      onMouseLeave={() => setIsMonthHovered(false)}
                                      className={cn(
                                          "h-6 w-full z-20 text-[11px] font-black uppercase tracking-tighter rounded-br-lg focus:outline-none flex items-center justify-center transition-colors duration-200", 
                                          isMonthOpen ? "bg-primary text-primary-foreground" : isMonthHovered ? "bg-primary/20 text-primary" : "bg-transparent text-primary",
                                          "border border-t-0", 
                                      )}
                                      style={monthStyle} 
                                  >
                                      {format(displayMonth, 'MMM', { locale: ptBR }).substring(0, 3)}
                                  </button>
                              </PopoverTrigger>
                              <PopoverContent className="p-0 w-[120px] bg-transparent border-0 shadow-none z-[1002]" align="end" sideOffset={4} onOpenAutoFocus={(e) => e.preventDefault()} style={{ pointerEvents: 'auto' }}>
                                  <div className="bg-background/80 backdrop-blur-xl backdrop-saturate-150 border border-primary/10 shadow-2xl rounded-xl overflow-hidden w-full flex flex-col pointer-events-auto ring-1 ring-black/5">
                                       <div className="flex justify-center items-center h-6 cursor-pointer text-primary bg-background/40 hover:bg-primary hover:text-primary-foreground transition-colors border-b border-primary/10 active:bg-primary/90 z-10 backdrop-blur-md" onMouseEnter={() => startScroll(-10)} onMouseLeave={stopScroll} onMouseDown={() => startScroll(-20)} onMouseUp={stopScroll}><ChevronUp className="h-3 w-3" /></div>
                                       <div ref={scrollRef} className="max-h-[200px] overflow-y-auto p-1 flex flex-col gap-0.5 pointer-events-auto outline-none scrollbar-hide" onWheel={(e) => e.stopPropagation()} tabIndex={0} style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}><style>{`.scrollbar-hide::-webkit-scrollbar { display: none; }`}</style>
                                          {months.map((m, idx) => {
                                              const isSelected = displayMonth.getMonth() === idx;
                                              return (
                                                  <div 
                                                      key={m} 
                                                      ref={isSelected ? selectedRef : null} 
                                                      className={cn("relative flex cursor-pointer select-none items-center rounded-sm px-3 py-2 text-sm outline-none transition-colors hover:bg-primary/20 hover:text-primary font-medium capitalize", isSelected && "bg-primary text-primary-foreground font-bold hover:bg-primary hover:text-primary-foreground")} 
                                                      onClick={() => handleMonthSelect(idx)}
                                                  >
                                                      {m}
                                                  </div>
                                              )
                                          })}
                                       </div>
                                       <div className="flex justify-center items-center h-6 cursor-pointer text-primary bg-background/40 hover:bg-primary hover:text-primary-foreground transition-colors border-t border-primary/10 active:bg-primary/90 z-10 backdrop-blur-md" onMouseEnter={() => startScroll(10)} onMouseLeave={stopScroll} onMouseDown={() => startScroll(20)} onMouseUp={stopScroll}><ChevronDown className="h-3 w-3" /></div>
                                  </div>
                              </PopoverContent>
                          </Popover>
                      </div>
                  </div>

                  {/* Year Content */}
                  <PopoverContent className="p-0 w-[120px] bg-transparent border-0 shadow-none z-[1002]" align="start" sideOffset={4} onOpenAutoFocus={(e) => e.preventDefault()} style={{ pointerEvents: 'auto' }}>
                        <div className="bg-background/80 backdrop-blur-xl backdrop-saturate-150 border border-primary/10 shadow-2xl rounded-xl overflow-hidden w-full flex flex-col pointer-events-auto ring-1 ring-black/5">
                            <div className="flex items-center justify-center gap-0 p-1 pb-1">
                                {Array.from({ length: 4 }).map((_, idx) => {
                                    const powers = [1000, 100, 10, 1];
                                    const power = powers[idx];
                                    const currentVal = parseInt(tempYear || new Date().getFullYear().toString(), 10);
                                    const currentStr = (tempYear || new Date().getFullYear().toString()).padStart(4, '0');
                                    const digit = currentStr[idx];
                                    const canIncrement = currentVal + power <= 2100;
                                    const canDecrement = currentVal - power >= 1900;
                                    return (
                                        <div key={idx} className="flex flex-col items-center gap-0 w-6" onWheel={(e) => { e.stopPropagation(); e.preventDefault(); if (e.deltaY < 0) handleYearChange(power); else handleYearChange(-power); }}>
                                            <button className={cn("h-5 w-full flex items-center justify-center cursor-pointer text-primary/70 hover:text-primary transition-colors active:scale-95 hover:bg-primary/10 rounded-sm focus:outline-none mb-0.5", !canIncrement && "opacity-0 pointer-events-none")} onMouseDown={(e) => { e.preventDefault(); handleYearChange(power); }} tabIndex={-1}><ChevronUp className="h-3 w-3" /></button>
                                            <div className="h-7 w-full flex items-center justify-center font-bold text-base text-primary select-none pointer-events-none border-y border-primary/10 bg-primary/5">{digit}</div>
                                            <button className={cn("h-5 w-full flex items-center justify-center cursor-pointer text-primary/70 hover:text-primary transition-colors active:scale-95 hover:bg-primary/10 rounded-sm focus:outline-none mt-0.5", !canDecrement && "opacity-0 pointer-events-none")} onMouseDown={(e) => { e.preventDefault(); handleYearChange(-power); }} tabIndex={-1}><ChevronDown className="h-3 w-3" /></button>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="w-full border-t border-primary/10 p-0"><button className="w-full h-7 rounded-none rounded-b-xl text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer text-primary bg-background/40 hover:bg-primary hover:text-primary-foreground active:bg-primary/90 backdrop-blur-md shadow-none" onClick={confirmYear}>OK</button></div>
                        </div>
                  </PopoverContent>
              </Popover>
          </div>

          {/* Navigation Buttons - Aligned to Top (Arrow Level) */}
           <div className="flex items-center gap-0 rounded-lg border border-primary/10 overflow-hidden self-start h-6">
              <button
                 className={cn(buttonVariants({ variant: 'ghost' }), 'h-6 w-6 bg-transparent p-0 text-primary hover:bg-primary hover:text-primary-foreground rounded-none transition-colors focus:bg-primary focus:text-primary-foreground ring-0 focus:ring-0 outline-none border-r border-primary/10')}
                 onClick={() => previousMonth && goToMonth(previousMonth)}
                 disabled={!previousMonth}
              >
                  <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                 className={cn(buttonVariants({ variant: 'ghost' }), 'h-6 w-6 bg-transparent p-0 text-primary hover:bg-primary hover:text-primary-foreground rounded-none transition-colors focus:bg-primary focus:text-primary-foreground ring-0 focus:ring-0 outline-none')}
                 onClick={() => nextMonth && goToMonth(nextMonth)}
                 disabled={!nextMonth}
              >
                  <ChevronRight className="h-4 w-4" />
              </button>
          </div>
      </div>
  );
};

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  const [isYearOpen, setIsYearOpen] = useState(false);
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [isArrowHovered, setIsArrowHovered] = useState(false);
  const [isYearHovered, setIsYearHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isMonthHovered, setIsMonthHovered] = useState(false);
  const [isArrowActive, setIsArrowActive] = useState(false);

  // Global Interaction Cleanup
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      // If we clicked outside the header components, clear everything
      if (!target.closest('[data-calendar-header="true"]')) {
        setIsFocused(false);
        setIsYearHovered(false);
        setIsMonthHovered(false);
        setIsArrowHovered(false);
        setIsArrowActive(false);
        setIsYearOpen(false);
        setIsMonthOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const contextValue: CalendarContextValue = {
      isYearHovered, setIsYearHovered,
      isFocused, setIsFocused,
      isMonthHovered, setIsMonthHovered,
      isYearOpen, setIsYearOpen,
      isMonthOpen, setIsMonthOpen,
      isArrowHovered, setIsArrowHovered,
      isArrowActive, setIsArrowActive
  };

  return (
    <CalendarContext.Provider value={contextValue}>
        <div className="relative">
        <DayPicker
        showOutsideDays={showOutsideDays}
        className={cn('p-2 w-fit', className)}
        fromYear={1900}
        toYear={2100}
        classNames={{
            months: 'flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0',
            month: 'space-y-4',
            table: 'w-full border-collapse space-y-1',
            head_row: 'flex gap-1',
            head_cell:
            'text-muted-foreground rounded-md w-9 font-normal text-[0.8rem] first:text-primary first:bg-primary/5 last:text-primary last:bg-primary/5', // Weekend Header
            row: 'flex w-full mt-2 gap-1',
            cell: 'h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20 first:text-primary first:bg-primary/5 last:text-primary last:bg-primary/5', // Weekend Cells
            day: cn(
            buttonVariants({ variant: 'ghost' }),
            'h-9 w-9 p-0 font-normal aria-selected:opacity-100 transition-colors hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground'
            ),
            day_range_end: 'day-range-end',
            day_today:
            'bg-transparent text-primary border-2 border-primary !font-extrabold opacity-100 hover:bg-primary hover:text-primary-foreground',
            day_selected:
            'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground first:text-primary-foreground last:text-primary-foreground',
            day_outside:
            'day-outside text-muted-foreground opacity-50 aria-selected:opacity-100 aria-selected:bg-transparent aria-selected:text-primary-foreground aria-selected:hover:!bg-transparent aria-selected:hover:!text-primary-foreground',
            day_disabled: 'text-muted-foreground opacity-50',
            day_range_middle:
            'aria-selected:bg-accent aria-selected:text-accent-foreground',
            day_hidden: 'invisible',
            ...classNames,
        }}
        components={{
            Caption: CustomCaption,
        }}
        {...props}
        />
        </div>
    </CalendarContext.Provider>
  );
}
Calendar.displayName = 'Calendar';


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
  const [inputValue, setInputValue] = useState("")
  const [isOpen, setIsOpen] = useState(false)

  // Sync input value when date prop changes
  useEffect(() => {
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
    setIsOpen(false) // Close on select
    // Input update handled by useEffect
  }

  return (
    <div className={cn(
        "group flex w-full items-center rounded-md border border-input bg-background transition-colors duration-200 focus-within:border-primary relative",
        isOpen && "border-primary ring-1 ring-primary",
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

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant={"ghost"}
            className={cn(
              "h-[calc(100%+2px)] -mr-[1px] w-10 px-0 rounded-l-none rounded-r-md transition-all duration-200 focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:ring-transparent focus-visible:outline-none z-10",
              "text-muted-foreground",
              "hover:bg-primary hover:text-white",
              "data-[state=open]:bg-primary data-[state=open]:text-primary-foreground",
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