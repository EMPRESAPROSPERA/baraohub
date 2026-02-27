// @ts-nocheck
import React from 'react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { WoodDocumentExtension } from '@/core/modules/document-editor/extensions/WoodDocumentExtension';
import { WoodSectionExtension } from '@/core/modules/document-editor/extensions/WoodSectionExtension';
import { WoodMultiColumnRowExtension } from '@/core/modules/document-editor/extensions/WoodMultiColumnRowExtension';
import { WoodColumnExtension } from '@/core/modules/document-editor/extensions/WoodColumnExtension';
import { WoodTextExtension } from '@/core/modules/document-editor/extensions/WoodTextExtension';
import { DiviBuilderRoot } from '@/core/modules/visual-builder/divi';

const DiviTest = () => {
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                document: false,
            }),
            WoodDocumentExtension,
            WoodSectionExtension,
            WoodMultiColumnRowExtension,
            WoodColumnExtension,
            WoodTextExtension,
        ],
        content: `
            <wood-section>
                <wood-multi-column-row>
                    <wood-column>
                        <wood-text>Hello world</wood-text>
                    </wood-column>
                </wood-multi-column-row>
            </wood-section>
        `,
    });

    console.log('[DiviTest] Rendering with editor:', !!editor);

    return (
        <div style={{ height: '100vh', width: '100vw', background: '#f5f5f5', padding: '20px' }}>
            <h1 style={{ marginBottom: '10px', fontSize: '14px', color: '#666' }}>Divi 5 Fidelity Test (Lab)</h1>
            <ErrorBoundary fallback={<div style={{ padding: '20px', color: 'red' }}>Error loading Divi Builder. Check console.</div>}>
                <div style={{ height: 'calc(100% - 30px)', border: '1px solid #ccc', borderRadius: '8px', overflow: 'hidden' }}>
                    <DiviBuilderRoot editor={editor} />
                </div>
            </ErrorBoundary>
        </div>
    );
};

class ErrorBoundary extends React.Component<{ children: React.ReactNode, fallback: React.ReactNode }, { hasError: boolean }> {
    constructor(props: unknown) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() {
        return { hasError: true };
    }
    componentDidCatch(error: unknown, errorInfo: unknown) {
        console.error('[ErrorBoundary] Caught error:', error, errorInfo);
    }
    render() {
        if (this.state.hasError) return this.props.fallback;
        return this.props.children;
    }
}

export default DiviTest;
