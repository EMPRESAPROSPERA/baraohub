import React from 'react';

// Import official Divi 5 CSS files for visual fidelity
// Import official Divi 5 CSS files for visual fidelity


import { DiviBuilderShell } from './includes/builder-5/visual-builder/packages/visual-builder-app/src/DiviBuilderShell';

interface DiviBuilderRootProps {
    editor?: unknown; // Keeping prop for compatibility but reusing strict types inside
}

/**
 * DiviBuilderRoot
 * The absolute root of the Divi Visual Builder clone.
 * Mirrors #et-fb-app
 */
export const DiviBuilderRoot: React.FC<DiviBuilderRootProps> = () => {
    React.useEffect(() => {
        document.body.classList.add('et-fb');
        return () => document.body.classList.remove('et-fb');
    }, []);

    return (
        <DiviBuilderShell />
    );
};
