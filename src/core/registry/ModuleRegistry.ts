
import React from 'react';

// 0. Interface Canônica para Steps do Wizard (Epic 1 — Story 1.1)
// Intentionally uses `any` — generic wizard interface for dynamically-typed form data.
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface StepProps {
  data: Record<string, any>;
  onChange: (field: string, value: any) => void;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// 1. Definição do Lego (Feature)
export interface FeatureDefinition {
  id: string;
  name: string;
  type: 'component' | 'logic' | 'layout';
  component: React.ComponentType<StepProps>;
  defaultConfig?: Record<string, unknown>;
}

// 1.1 Definição de Tokens de Design
export interface DesignTokenProfile {
  id: string;
  name: string;
  tokens: {
    radius: string; // 'rounded-md', 'rounded-xl', 'rounded-none'
    border: string; // 'border', 'border-2', 'border-dashed'
    shadow: string; // 'shadow-sm', 'shadow-xl', 'shadow-none'
    spacing: string; // 'p-4', 'p-6'
    inputVariant: 'default' | 'filled' | 'underlined';
  }
}

// 2. Definição do Kit (Bundle)
export interface FeatureBundle {
  id: string; // ex: 'madereira_standard'
  features: Record<string, boolean | Record<string, unknown>>; // feature_id -> enabled/config
  designProfileId?: string;
}

// 3. O Container de Registro (Singleton)
class Registry {
  private features = new Map<string, FeatureDefinition>();
  private layouts = new Map<string, React.ComponentType<unknown>>();
  private profiles = new Map<string, DesignTokenProfile>();

  registerFeature(def: FeatureDefinition) {
    this.features.set(def.id, def);
    console.log(`[Registry] Feature registered: ${def.id}`);
  }

  registerDesignProfile(profile: DesignTokenProfile) {
    this.profiles.set(profile.id, profile);
    console.log(`[Registry] Design Profile registered: ${profile.id}`);
  }

  getFeature(id: string): FeatureDefinition | undefined {
    return this.features.get(id);
  }

  getComponent(id: string): React.ComponentType<unknown> | null {
    return this.features.get(id)?.component || null;
  }

  getDesignProfile(id: string): DesignTokenProfile | undefined {
    return this.profiles.get(id);
  }
}

export const ModuleRegistry = new Registry();
