import React, { useRef, useState, useEffect } from 'react';
import { DayPicker } from 'react-day-picker';
import { cn } from "@/core/ui/utils";
import { buttonVariants } from "@/core/ui/library/button";
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverAnchor,
} from "@/core/ui/library/popover";

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-2 min-w-[300px]', className)}
      captionLayout="dropdown-buttons"
      fromYear={1900}
      toYear={2100}
      classNames={{
        months: 'flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0',
        month: 'space-y-4',
        caption: 'flex pt-1 relative items-center justify-between px-0 gap-1',
        caption_label: 'hidden', 
        caption_dropdowns: 'relative h-12 w-[120px] [&_label]:hidden',
        dropdown_month: 'relative inline-flex items-center font-bold capitalize',
        dropdown_year: 'relative inline-flex items-center font-bold',
        vhidden: 'hidden', 
        nav: 'flex items-center p-0 rounded-lg border border-primary/10 overflow-hidden gap-0',
        nav_button: cn(
          buttonVariants({ variant: 'ghost' }),
          'h-7 w-6 bg-transparent p-0 text-primary hover:bg-primary hover:text-primary-foreground rounded-none transition-colors focus:bg-primary focus:text-primary-foreground ring-0 focus:ring-0 outline-none'
        ),
        nav_button_previous: 'border-r border-primary/10',
        nav_button_next: '',
        table: 'w-full border-collapse space-y-1',
        head_row: 'flex',
        head_cell:
          'text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]',
        row: 'flex w-full mt-2',
        cell: 'h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20',
        day: cn(
          buttonVariants({ variant: 'ghost' }),
          'h-9 w-9 p-0 font-normal aria-selected:opacity-100 transition-colors hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground'
        ),
        day_range_end: 'day-range-end',
        day_selected:
          'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground',
        day_today: 'bg-transparent text-primary border border-primary font-bold hover:bg-primary hover:text-primary-foreground',
        day_outside:
          'day-outside text-muted-foreground opacity-50 aria-selected:bg-accent/50 aria-selected:text-muted-foreground aria-selected:opacity-30',
        day_disabled: 'text-muted-foreground opacity-50',
        day_range_middle:
          'aria-selected:bg-accent aria-selected:text-accent-foreground',
        day_hidden: 'invisible',
        ...classNames,
      }}
      components={{
        IconLeft: ({ ...props }) => <ChevronLeft className="h-4 w-4" />,
        IconRight: ({ ...props }) => <ChevronRight className="h-4 w-4" />,
        Dropdown: ({ value, onChange, children, ...props }) => {
          const options = React.Children.toArray(children) as React.ReactElement<React.HTMLProps<HTMLOptionElement>>[];
          const selected = value?.toString();
          const selectedOption = options.find((child) => child.props.value?.toString() === selected);
          
          const isYear = options.length > 12;

          
          const [isOpen, setIsOpen] = useState(false);
          const [tempYear, setTempYear] = useState<string | null>(null);
          const [isYearHovered, setIsYearHovered] = useState(false);
          const [isFocused, setIsFocused] = useState(false);
          
          const scrollRef = useRef<HTMLDivElement>(null);
          const selectedRef = useRef<HTMLDivElement>(null);

          const intervalRef = useRef<NodeJS.Timeout | null>(null);

          // Initialize tempYear when opening
          useEffect(() => {
            if (isOpen && isYear) {
                setTempYear(selected || new Date().getFullYear().toString());
            }
          }, [isOpen, selected, isYear]);

          const handleSelect = (newValue: string) => {
            const changeEvent = {
              target: { value: newValue },
            } as React.ChangeEvent<HTMLSelectElement>;
            onChange?.(changeEvent);
            setIsOpen(false);
          };

          // Logic for Month List
          useEffect(() => {
            if (isOpen && !isYear && selectedRef.current) {
              setTimeout(() => {
                selectedRef.current?.scrollIntoView({ block: "center", behavior: "instant" });
              }, 50);
            }
            return () => stopScroll();
          }, [isOpen, isYear]);

          const scroll = (amount: number) => {
             if (scrollRef.current) {
                scrollRef.current.scrollBy({ top: amount, behavior: 'auto' });
             }
          };

          const startScroll = (amount: number) => {
             scroll(amount);
             if (intervalRef.current) clearInterval(intervalRef.current);
             intervalRef.current = setInterval(() => {
                 scroll(amount);
             }, 50);
          };

          const stopScroll = () => {
             if (intervalRef.current) {
                 clearInterval(intervalRef.current);
                 intervalRef.current = null;
             }
          };

          const MIN_YEAR = 1900;
          const MAX_YEAR = 2100;

          /* Logic for Year Arithmetic */
          const handleYearChange = (amount: number) => {
             if (!tempYear) return;
             const currentVal = parseInt(tempYear, 10);
             const newVal = currentVal + amount;
             
             if (newVal >= MIN_YEAR && newVal <= MAX_YEAR) {
                setTempYear(newVal.toString());
             }
          };

          const confirmYear = () => {
             if (tempYear) {
                 handleSelect(tempYear);
             } else {
                 setIsOpen(false);
             }
          };

          /* Split Year Components */
          if (isYear) {
             const showActive = (isYearHovered || isOpen) && !isFocused;
             const showArrow = showActive || isFocused; // Arrow visible during focus
             
             const activeBgClass = showActive ? "bg-primary" : "bg-transparent";
             const activeTextClass = showActive ? "text-primary-foreground" : "text-primary";
             
             // Focus Border Logic
             const mainBorder = isFocused ? "border-primary" : "border-primary/10";
             const dividerBorder = isFocused ? "border-transparent" : "border-primary/10";

             return (
                <Popover 
                    open={isOpen} 
                    onOpenChange={(open) => {
                        if (!open && tempYear) handleSelect(tempYear);
                        else setIsOpen(open);
                    }} 
                    modal={false}
                >
                    {/* Year Input Area (Left) */}
                    <PopoverAnchor asChild>
                        <div 
                            className={cn(
                                "absolute left-0 top-0 h-full w-[80px] z-10 rounded-l-lg transition-colors duration-200 flex items-center justify-center focus-within:ring-0", 
                                activeBgClass,
                                activeTextClass,
                                `border-l border-y ${mainBorder}` // Removed border-r, using mainBorder
                            )}
                            onMouseEnter={() => setIsYearHovered(true)}
                            onMouseLeave={() => setIsYearHovered(false)}
                        >
                            <input 
                                className={cn(
                                    "h-full w-full bg-transparent border-none p-0 text-3xl font-bold focus:ring-0 focus:outline-none text-center cursor-text placeholder:text-inherit",
                                    activeTextClass
                                )}
                                value={selected || ""}
                                onFocus={() => setIsFocused(true)}
                                onBlur={() => setIsFocused(false)}
                                onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                                    if (val.length === 4) {
                                        const num = parseInt(val, 10);
                                        if (num >= 1900 && num <= 2100) handleSelect(val);
                                    } else {
                                        const changeEvent = { target: { value: val } } as React.ChangeEvent<HTMLSelectElement>;
                                        onChange?.(changeEvent);
                                    }
                                }}
                            />
                        </div>
                    </PopoverAnchor>

                    {/* Year Arrow Trigger (Top-Right) */}
                    <PopoverTrigger asChild>
                        <div 
                            className={cn(
                                "absolute right-0 top-0 h-6 w-[40px] z-10 flex items-center justify-center cursor-pointer transition-colors duration-200 rounded-tr-lg border-t border-r",
                                activeBgClass,
                                activeTextClass,
                                `border-l ${dividerBorder}`, // Vertical divider (hidden on focus)
                                `border-b ${mainBorder}`     // Horizontal divider
                            )}
                            onMouseEnter={() => setIsYearHovered(true)}
                            onMouseLeave={() => setIsYearHovered(false)}
                        >
                            <ChevronDown className={cn("h-4 w-4 transition-opacity duration-200", showArrow ? "opacity-100" : "opacity-0")} />
                        </div>
                    </PopoverTrigger>

                    <PopoverContent 
                        className="p-0 w-[120px] bg-transparent border-0 shadow-none z-[1002]" 
                        align="start" // Align to the start of the PopoverAnchor (Year Input)
                        sideOffset={4}
                        onOpenAutoFocus={(e) => e.preventDefault()}
                        style={{ pointerEvents: 'auto' }}
                    >
                        {/* Year Content (Preserved) */}
                         <div className="bg-background/80 backdrop-blur-xl backdrop-saturate-150 border border-primary/10 shadow-2xl rounded-xl overflow-hidden w-full flex flex-col pointer-events-auto ring-1 ring-black/5">
                                <div className="flex items-center justify-center gap-0 p-1 pb-1">
                                    {Array.from({ length: 4 }).map((_, idx) => {
                                        const powers = [1000, 100, 10, 1];
                                        const power = powers[idx];
                                        const currentVal = parseInt(tempYear || "2000", 10);
                                        const currentStr = (tempYear || "2000").padStart(4, '0');
                                        const digit = currentStr[idx];
                                        const canIncrement = currentVal + power <= MAX_YEAR;
                                        const canDecrement = currentVal - power >= MIN_YEAR;
                                        
                                        return (
                                            <div 
                                                key={idx} 
                                                className="flex flex-col items-center gap-0 w-6"
                                                onWheel={(e) => {
                                                    e.stopPropagation();
                                                    e.preventDefault();
                                                    if (e.deltaY < 0) handleYearChange(power);
                                                    else handleYearChange(-power);
                                                }}
                                            >
                                                <button 
                                                    className={cn(
                                                        "h-5 w-full flex items-center justify-center cursor-pointer text-primary/70 hover:text-primary transition-colors active:scale-95 hover:bg-primary/10 rounded-sm focus:outline-none mb-0.5",
                                                        !canIncrement && "opacity-0 pointer-events-none"
                                                    )}
                                                    onMouseDown={(e) => { e.preventDefault(); handleYearChange(power); }}
                                                    tabIndex={-1}
                                                >
                                                    <ChevronUp className="h-3 w-3" />
                                                </button>
                                                <div className="h-7 w-full flex items-center justify-center font-bold text-base text-primary select-none pointer-events-none border-y border-primary/10 bg-primary/5">
                                                    {digit}
                                                </div>
                                                <button 
                                                    className={cn(
                                                        "h-5 w-full flex items-center justify-center cursor-pointer text-primary/70 hover:text-primary transition-colors active:scale-95 hover:bg-primary/10 rounded-sm focus:outline-none mt-0.5",
                                                        !canDecrement && "opacity-0 pointer-events-none"
                                                    )}
                                                    onMouseDown={(e) => { e.preventDefault(); handleYearChange(-power); }}
                                                    tabIndex={-1}
                                                >
                                                    <ChevronDown className="h-3 w-3" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                                <div className="w-full border-t border-primary/10 p-0">
                                    <button
                                        className={cn(
                                            "w-full h-7 rounded-none rounded-b-xl text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer",
                                            "text-primary bg-background/40 hover:bg-primary hover:text-primary-foreground active:bg-primary/90 backdrop-blur-md shadow-none"
                                        )}
                                        onClick={confirmYear}
                                    >
                                        OK
                                    </button>
                                </div>
                            </div>
                     </PopoverContent>
                </Popover>
             );
          }

          /* Month Trigger (Bottom-Right) */
          return (
            <Popover open={isOpen} onOpenChange={setIsOpen} modal={false}>
              <PopoverTrigger asChild>
                <button
                  className={cn(
                    "absolute bottom-0 right-0 h-6 w-[40px] z-20 text-[11px] font-black uppercase tracking-tighter bg-transparent hover:bg-primary rounded-br-lg text-primary hover:text-primary-foreground focus:outline-none flex items-center justify-center transition-colors duration-200",
                    isOpen && "bg-primary text-primary-foreground"
                  )}
                >
                  {selectedOption?.props.children?.toString().substring(0, 3)}
                </button>
              </PopoverTrigger>
              <PopoverContent 
                className="p-0 w-[120px] bg-transparent border-0 shadow-none z-[1002]" 
                align="end" 
                sideOffset={4}
                onOpenAutoFocus={(e) => e.preventDefault()}
                style={{ pointerEvents: 'auto' }}
              >
                {/* Month Selector (List) */}
                <div className="bg-background/80 backdrop-blur-xl backdrop-saturate-150 border border-primary/10 shadow-2xl rounded-xl overflow-hidden w-full flex flex-col pointer-events-auto ring-1 ring-black/5">
                        {/* Scroll Up Button */}
                        <div 
                            className="flex justify-center items-center h-6 cursor-pointer text-primary bg-background/40 hover:bg-primary hover:text-primary-foreground transition-colors border-b border-primary/10 active:bg-primary/90 z-10 backdrop-blur-md"
                            onMouseEnter={() => startScroll(-10)}
                            onMouseLeave={stopScroll}
                            onMouseDown={() => startScroll(-20)}
                            onMouseUp={stopScroll}
                        >
                            <ChevronUp className="h-3 w-3" />
                        </div>

                        {/* Scroll Area */}
                        <div 
                            ref={scrollRef}
                            className="max-h-[200px] overflow-y-auto p-1 flex flex-col gap-0.5 pointer-events-auto outline-none scrollbar-hide"
                            onWheel={(e) => e.stopPropagation()}
                            tabIndex={0}
                            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                        >
                            <style>{`
                                .scrollbar-hide::-webkit-scrollbar {
                                    display: none;
                                }
                            `}</style>
                            {options.map((option) => {
                            const isSelected = option.props.value?.toString() === selected;
                            return (
                                <div
                                key={option.props.value?.toString()}
                                ref={isSelected ? selectedRef : null}
                                className={cn(
                                    "relative flex cursor-pointer select-none items-center rounded-sm px-3 py-2 text-sm outline-none transition-colors hover:bg-primary/20 hover:text-primary data-[disabled]:pointer-events-none data-[disabled]:opacity-50 font-medium capitalize",
                                    isSelected && "bg-primary text-primary-foreground font-bold hover:bg-primary hover:text-primary-foreground"
                                )}
                                onClick={() => {
                                    handleSelect(option.props.value?.toString() ?? "");
                                }}
                                >
                                {option.props.children}
                                </div>
                            )
                            })}
                        </div>

                        {/* Scroll Down Button */}
                        <div 
                            className="flex justify-center items-center h-6 cursor-pointer text-primary bg-background/40 hover:bg-primary hover:text-primary-foreground transition-colors border-t border-primary/10 active:bg-primary/90 z-10 backdrop-blur-md"
                            onMouseEnter={() => startScroll(10)}
                            onMouseLeave={stopScroll}
                            onMouseDown={() => startScroll(20)}
                            onMouseUp={stopScroll}
                        >
                            <ChevronDown className="h-3 w-3" />
                        </div>
                </div>
              </PopoverContent>
            </Popover>
          );
        },
      }}
      {...props}
    />
  );
}
Calendar.displayName = 'Calendar';

export { Calendar };