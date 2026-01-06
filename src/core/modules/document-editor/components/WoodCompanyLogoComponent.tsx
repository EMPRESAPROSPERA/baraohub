import React from 'react';
import { NodeViewProps } from '@tiptap/react';
import { WoodBlockWrapper } from './WoodBlockWrapper';
import baraoMadeirasLogo from '@/assets/barao-madeiras-logo.jpg';

export const WoodCompanyLogoComponent = (props: NodeViewProps) => {
    const { node } = props;
    const { src, width, opacity, alignment } = node.attrs;

    return (
        <WoodBlockWrapper 
            node={node}
            selected={props.selected}
            getPos={props.getPos}
            updateAttributes={props.updateAttributes}
            deleteNode={props.deleteNode}
            editor={props.editor}
            className="mb-2"
        >
            <div className={`flex w-full ${alignment === 'center' ? 'justify-center' : alignment === 'right' ? 'justify-end' : 'justify-start'}`}>
                <div style={{ width: `${width}px`, opacity: opacity / 100 }}>
                    <img 
                        src={src || baraoMadeirasLogo} 
                        alt="Company Logo" 
                        className="object-contain w-full h-auto"
                        style={{ display: 'block' }}
                    />
                </div>
            </div>
        </WoodBlockWrapper>
    );
};
