import React, { useEffect, useState } from 'react';

export const OnScreenLogger: React.FC = () => {
    const [logs, setLogs] = useState<string[]>([]);

    useEffect(() => {
        const originalLog = console.log;
        const originalError = console.error;
        const originalWarn = console.warn;

        const addLog = (type: string, args: unknown[]) => {
            const message = args.map(arg => 
                typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
            ).join(' ');
            setLogs(prev => [...prev, `[${type}] ${message}`].slice(-20)); // Keep last 20
        };

        console.log = (...args) => {
            originalLog(...args);
            addLog('LOG', args);
        };

        console.error = (...args) => {
            originalError(...args);
            addLog('ERR', args);
        };

        console.warn = (...args) => {
            originalWarn(...args);
            addLog('WRN', args);
        };

        return () => {
            console.log = originalLog;
            console.error = originalError;
            console.warn = originalWarn;
        };
    }, []);

    return (
        <div style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            width: '100%',
            height: '300px',
            backgroundColor: 'rgba(0,0,0,0.8)',
            color: '#0f0',
            fontFamily: 'monospace',
            fontSize: '12px',
            overflowY: 'auto',
            zIndex: 99999,
            padding: '10px',
            pointerEvents: 'none'
        }}>
            <h3>System Logs</h3>
            {logs.map((log, i) => (
                <div key={i} style={{ marginBottom: '4px', borderBottom: '1px solid #333' }}>
                    {log}
                </div>
            ))}
        </div>
    );
};
