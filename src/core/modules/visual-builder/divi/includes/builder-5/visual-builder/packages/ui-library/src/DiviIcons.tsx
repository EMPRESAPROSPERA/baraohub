import React from 'react';

export type DiviIconElement = {
    type: string;
    d?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: string | number;
    strokeLinecap?: string;
    strokeLinejoin?: string;
    width?: string | number;
    height?: string | number;
    x?: string | number;
    y?: string | number;
    r?: string | number;
    transform?: string;
    children?: DiviIconElement[];
    [key: string]: unknown;
};

export type DiviIconDefinition = {
    viewBox: string;
    paths?: string[];
    elements?: DiviIconElement[];
};

/**
 * Authentic Divi 5 SVG Icons extracted from build artifacts.
 */
import { DIVI_ICONS_DATA } from './DiviIconsData';

/**
 * Authentic Divi 5 SVG Icons extracted from build artifacts.
 */
export const DIVI_ICONS: Record<string, DiviIconDefinition> = DIVI_ICONS_DATA;


export type DiviIconName = keyof typeof DIVI_ICONS;
