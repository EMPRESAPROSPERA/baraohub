import moduleMetadata from '@/lib/divi/module-metadata.json';
import { DiviElementBase, ElementType } from './divi-types';

console.log('[ModuleRegistry] 📦 Carregando metadados de módulos...', Object.keys(moduleMetadata).length, 'módulos encontrados.');

// Basic type definitions based on the extracted JSON structure
export interface DiviModuleDefinition {
  name: string;
  d4Shortcode?: string;
  title: string;
  titles?: string;
  moduleIcon?: string;
  childModuleName?: string;
  childModuleTitle?: string;
  category: string;
  childrenName?: string[];
  attributes?: Record<string, DiviModuleAttribute>;
  settings?: DiviModuleSettings;
  [key: string]: unknown;
}

export interface DiviModuleAttribute {
  type?: string;
  selector?: string;
  styleProps?: Record<string, unknown>;
  settings?: Record<string, unknown>;
  default?: unknown;
  [key: string]: unknown;
}

export interface DiviModuleSettings {
  content?: string | 'auto';
  design?: string | 'auto';
  advanced?: string | 'auto';
  groups?: Record<string, DiviModuleGroup>;
  [key: string]: unknown;
}

export interface DiviModuleGroup {
  panel: string;
  priority: number;
  groupName: string;
  component?: {
    name: string;
    props?: Record<string, unknown>;
  };
  [key: string]: unknown;
}

// The raw data from the JSON file
export const rawModuleMetadata: Record<string, DiviModuleDefinition> = moduleMetadata as unknown;

/**
 * Registry class to access module definitions.
 */
export class ModuleRegistry {
  private static definitions: Record<string, DiviModuleDefinition> = rawModuleMetadata;

  static get(name: string): DiviModuleDefinition | undefined {
    // console.log(`[ModuleRegistry] Buscando módulo: ${name}`);
    // Attempt exact match first
    if (this.definitions[name]) return this.definitions[name];
    
    // Attempt match by full name "divi/name"
    // The keys in JSON are short names e.g. "accordion"
    // The "name" field is "divi/accordion"
    const shortName = name.replace('divi/', '');
    return this.definitions[shortName];
  }

  static getAll(): Record<string, DiviModuleDefinition> {
    return this.definitions;
  }

  /**
   * Returns a list of all module names (keys)
   */
  static getModuleNames(): string[] {
    return Object.keys(this.definitions);
  }
}

export function getModuleSchema(name: string): DiviModuleDefinition | undefined {
  return ModuleRegistry.get(name);
}

export function createDefaultElement(type: ElementType, parentId: string | null): DiviElementBase {
  console.log(`[ModuleRegistry] Criando elemento default para: ${type}`);
  const schema = getModuleSchema(type);
  
  if (!schema) {
      console.warn(`[ModuleRegistry] ⚠️ Esquema não encontrado para o tipo: ${type}`);
  }

  // Use merged defaultAttrs from our JSON metadata
  const defaultAttrs = schema?.defaultAttrs ? JSON.parse(JSON.stringify(schema.defaultAttrs)) : {};

  return {
      id: '', // will be overwritten by store
      type,
      parentId,
      attrs: defaultAttrs,
      children: []
  };
}
