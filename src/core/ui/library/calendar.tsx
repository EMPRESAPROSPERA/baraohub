import React from 'react';
import { DayPicker } from 'react-day-picker';
import { cn } from "@/core/ui/utils";
import { buttonVariants } from "@/core/ui/library/button";
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/core/ui/library/popover";
import { ScrollArea } from "@/core/ui/library/scroll-area";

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
      className={cn('p-3', className)}
      captionLayout="dropdown-buttons"
      fromYear={1900}
      toYear={2100}
      classNames={{
        months: 'flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0',
        month: 'space-y-4',
        caption: 'flex pt-1 relative items-center justify-between px-1',
        caption_label: 'hidden', 
        caption_dropdowns: 'flex flex-row-reverse gap-0.5 items-center [&_label]:hidden',
        dropdown_month: 'relative inline-flex items-center font-bold capitalize',
        dropdown_year: 'relative inline-flex items-center font-bold',
        vhidden: 'hidden', 
        nav: 'flex items-center gap-1',
        nav_button: cn(
          buttonVariants({ variant: 'outline' }),
          'h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 transition-opacity'
        ),
        nav_button_previous: '',
        nav_button_next: '',
        table: 'w-full border-collapse space-y-1',
        head_row: 'flex',
        head_cell:
          'text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]',
        row: 'flex w-full mt-2',
        cell: 'h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-accent/50 [&:has([aria-selected])]:bg-accent first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20',
        day: cn(
          buttonVariants({ variant: 'ghost' }),
          'h-9 w-9 p-0 font-normal aria-selected:opacity-100 transition-colors'
        ),
        day_range_end: 'day-range-end',
        day_selected:
          'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground',
        day_today: 'bg-accent text-accent-foreground',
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
          const selectedValue = value?.toString();
          const selectedOption = options.find((child) => child.props.value?.toString() === selectedValue);
          
          // Distinguish Year from Month by option count
          const isYear = options.length > 12;
          const widthClass = isYear ? "w-[56px]" : "w-[102px]";
          
          const handleSelect = (newValue: string) => {
            const changeEvent = {
              target: { value: newValue },
            } as React.ChangeEvent<HTMLSelectElement>;
            onChange?.(changeEvent);
          };
          
          const [isOpen, setIsOpen] = React.useState(false);

          return (
            <Popover open={isOpen} onOpenChange={setIsOpen} modal={false}>
              <PopoverTrigger asChild>
                <button
                  className={cn(
                    "h-8 bg-transparent border-0 px-1 border-none shadow-none focus:ring-0 text-[15px] font-bold capitalize hover:bg-primary/10 rounded-lg transition-all flex items-center justify-center gap-0 select-none text-primary focus:outline-none ring-0 outline-none",
                    widthClass
                  )}
                >
                  {selectedOption?.props.children}
                </button>
              </PopoverTrigger>
              <PopoverContent className="p-0 w-auto bg-transparent border-0 shadow-none z-[1002]" align="start" sideOffset={5}>
                 <div className="bg-background/98 backdrop-blur-xl border border-primary/10 shadow-2xl rounded-xl overflow-hidden min-w-[120px]">
                    <ScrollArea className="h-[280px]">
                      <div className="p-1 flex flex-col gap-0.5">
                        {options.map((option) => (
                          <div
                            key={option.props.value?.toString()}
                            className={cn(
                              "relative flex cursor-pointer select-none items-center rounded-sm px-3 py-2 text-sm outline-none transition-colors hover:bg-primary/10 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 font-medium capitalize",
                              option.props.value?.toString() === selectedValue && "bg-primary/10 text-primary font-bold"
                            )}
                            onClick={() => {
                                handleSelect(option.props.value?.toString() ?? "");
                                setIsOpen(false);
                            }}
                          >
                            {option.props.children}
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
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