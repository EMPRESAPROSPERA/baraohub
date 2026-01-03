import React from 'react';
import { Database } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { Button } from "@/core/ui/library/button";
import { DataBindingService } from '../../services/DataBindingService';

interface DynamicTagPickerProps {
  onPick: (tagId: string) => void;
}

export const DynamicTagPicker = ({ onPick }: DynamicTagPickerProps) => {
  const tags = DataBindingService.tags;
  const categories = Array.from(new Set(tags.map(t => t.category)));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Insert Dynamic Data">
          <Database className="h-4 w-4 text-green-600" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Dynamic Data</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {categories.map(category => (
          <React.Fragment key={category}>
            <DropdownMenuLabel className="text-xs uppercase text-muted-foreground mt-2">
              {category}
            </DropdownMenuLabel>
            {tags.filter(t => t.category === category).map(tag => (
              <DropdownMenuItem 
                key={tag.id}
                onClick={() => onPick(`{{${tag.id}}}`)}
                className="cursor-pointer"
              >
                <span>{tag.label}</span>
                <span className="ml-auto text-xs text-muted-foreground opacity-50">
                  {tag.id}
                </span>
              </DropdownMenuItem>
            ))}
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
