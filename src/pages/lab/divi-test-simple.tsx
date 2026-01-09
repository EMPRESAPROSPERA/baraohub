import React from 'react';
import { DiviBuilderShell } from '@/core/modules/visual-builder/divi';

const DiviTestSimple = () => {
    return (
        <div style={{ height: '100vh', width: '100vw' }}>
            <h1>Testing Divi Builder</h1>
            <DiviBuilderShell />
        </div>
    );
};

export default DiviTestSimple;
