export const DIVIDER_STYLES = {
    none: { label: 'Nenhum', path: '' },
    slant: { 
        label: 'Inclinado (Slant)', 
        path: 'M0,100 L100,0 L100,100 Z', 
        viewBox: '0 0 100 100', 
        preserveAspectRatio: 'none' 
    },
    wave: { 
        label: 'Onda (Wave)', 
        path: 'M0,60 C30,75 70,45 100,60 L100,100 L0,100 Z', 
        viewBox: '0 0 100 100', 
        preserveAspectRatio: 'none' 
    },
    triangle: { 
        label: 'Triângulo', 
        path: 'M0,100 L50,0 L100,100 Z', 
        viewBox: '0 0 100 100', 
        preserveAspectRatio: 'none' 
    },
    clouds: {
        label: 'Nuvens',
        path: 'M0,100 C20,100 20,60 40,60 C60,60 60,100 80,100 C100,100 100,60 120,60 L120,100 Z', // Simplified
        viewBox: '0 0 120 100',
        preserveAspectRatio: 'none'
    },
    curve: {
        label: 'Curva',
        path: 'M0,100 L0,20 C50,20 50,80 100,80 L100,100 Z',
        viewBox: '0 0 100 100',
        preserveAspectRatio: 'none'
    }
} as const;

export type DividerStyleKey = keyof typeof DIVIDER_STYLES;
