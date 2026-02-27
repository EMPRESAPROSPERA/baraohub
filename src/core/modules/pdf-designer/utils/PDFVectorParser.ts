import { PDFElement } from '../utils/PDFRendererEngine';

/**
 * Robust PDF Vector Parser
 * Translates PDF operator lists from pdf.js into editable PDFElement objects.
 * Handles: Path construction, CTM (Transforms), Stroke/Fill styles, and Coordinate flipping.
 */
export class PDFVectorParser {
    private ctm: number[] = [1, 0, 0, 1, 0, 0]; // Current Transform Matrix
    private ctmStack: number[][] = [];
    private currentPath: string = '';
    private elements: PDFElement[] = [];
    
    // Graphic State
    private strokeColor: string = '#000000';
    private fillColor: string = 'transparent';
    private lineWidth: number = 1;
    private opacity: number = 1;
    
    // Text State
    private textMatrix: number[] = [1, 0, 0, 1, 0, 0];
    private textLineMatrix: number[] = [1, 0, 0, 1, 0, 0];
    private fontSize: number = 12;
    private fontFamily: string = 'Helvetica';

    constructor(private viewportHeight: number, private page?: unknown, private fontStyles?: unknown) {}

    /**
     * Entry point: Processes pdf.js operator list
     */
    public parse(opList: { fnArray: number[], argsArray: unknown[] }, pageIndex: number, pdfjsOPS?: unknown): PDFElement[] {
        const { fnArray, argsArray } = opList;
        // Use provided OPS, Global OPS, or fallback
        const OPS = pdfjsOPS || (window as unknown).pdfjsLib?.OPS || (window as unknown).pdfjs?.OPS || {};
        
        console.log(`[PDFVectorParser] Starting parse for page ${pageIndex}. Ops: ${fnArray.length}. OPS available: ${Object.keys(OPS).length > 0}`);

        for (let i = 0; i < fnArray.length; i++) {
            const fn = fnArray[i];
            const args = argsArray[i];

            try {
                this.handleOp(fn, args, OPS);
            } catch (err) {
                // Only log error once per op type to avoid flood
                if (i < 50 || i % 100 === 0) {
                    console.warn(`[PDFVectorParser] Error processing op index ${i} (fn: ${fn}):`, err);
                }
            }
        }

        return this.elements;
    }

    private handleOp(fn: number, args: unknown[], OPS: unknown) {
        switch (fn) {
            // -- Transformation Matrix --
            case OPS.transform:
                this.applyTransform(args);
                break;
            case OPS.save:
                this.ctmStack.push([...this.ctm]);
                break;
            case OPS.restore:
                if (this.ctmStack.length > 0) {
                    this.ctm = this.ctmStack.pop()!;
                }
                break;

            // -- Individual Path Construction --
            case OPS.moveTo:
                this.addMoveTo(args[0], args[1]);
                break;
            case OPS.lineTo:
                this.addLineTo(args[0], args[1]);
                break;
            case OPS.curveTo:
                this.addCurveTo(args[0], args[1], args[2], args[3], args[4], args[5]);
                break;
            case OPS.curveTo2:
                this.addCurveTo2(args[0], args[1], args[2], args[3]);
                break;
            case OPS.curveTo3:
                this.addCurveTo3(args[0], args[1], args[2], args[3]);
                break;
            case OPS.closePath:
                this.currentPath += `Z `;
                break;
            case OPS.rectangle:
                this.addRect(args[0], args[1], args[2], args[3]);
                break;

            // -- Aggregated Path Construction (Optimized) --
            case OPS.constructPath:
                // Note: args[0] is usually ops, args[1] is params
                // But if args[0] is a number, it might be a different build
                if (Array.isArray(args[0]) || (args[0] && typeof args[0] === 'object' && Symbol.iterator in args[0])) {
                    this.buildPath(args[0], args[1]);
                } else {
                    console.log("[PDFVectorParser] DEBUG: constructPath with unusual args:", args);
                }
                break;

            // -- Path Painting --
            case OPS.stroke:
                this.commitPath('stroke');
                break;
            case OPS.fill:
            case OPS.eoFill:
                this.commitPath('fill');
                break;
            case OPS.fillStroke:
            case OPS.eoFillStroke:
                this.commitPath('both');
                break;

            // -- Styling --
            case OPS.setLineWidth:
                this.lineWidth = args[0];
                break;
            case OPS.setStrokeRGBColor:
                this.strokeColor = this.rgbToHex(args[0], args[1], args[2]);
                break;
            case OPS.setFillRGBColor:
                this.fillColor = this.rgbToHex(args[0], args[1], args[2]);
                break;
            case OPS.setGState:
                // Handle opacity if present in ExtGState
                break;

            // -- Text State & Content --
            case OPS.setFont:
                this.fontFamily = args[0];
                this.fontSize = args[1];
                break;
            case OPS.setTextMatrix:
                this.textMatrix = [args[0], args[1], args[2], args[3], args[4], args[5]];
                this.textLineMatrix = [...this.textMatrix];
                break;
            case OPS.showText:
                this.handleShowText(args[0]);
                break;
            case OPS.showTextWithPositioning:
                this.handleShowText(args[0], true);
                break;
            case OPS.nextLine:
                // T* Move to start of next line
                break;

            // -- Images --
            case OPS.paintImageXObject:
                this.handleImage(args[0]);
                break;
            case OPS.paintInlineImageXObject:
                // Inline images are rarer and harder, but can be added
                break;
        }
    }

    private applyTransform(m: number[]) {
        const [a, b, c, d, e, f] = this.ctm;
        const [a1, b1, c1, d1, e1, f1] = m;
        // Matrix Multiplication
        this.ctm = [
            a * a1 + c * b1,
            b * a1 + d * b1,
            a * c1 + c * d1,
            b * c1 + d * d1,
            a * e1 + c * f1 + e,
            b * e1 + d * f1 + f
        ];
    }

    private addMoveTo(x: number, y: number) {
        const [tx, ty] = this.transformPoint(x, y);
        this.currentPath += `M ${tx.toFixed(2)} ${ty.toFixed(2)} `;
    }

    private addLineTo(x: number, y: number) {
        const [tx, ty] = this.transformPoint(x, y);
        this.currentPath += `L ${tx.toFixed(2)} ${ty.toFixed(2)} `;
    }

    private addCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) {
        const [t1x, t1y] = this.transformPoint(cp1x, cp1y);
        const [t2x, t2y] = this.transformPoint(cp2x, cp2y);
        const [tx, ty] = this.transformPoint(x, y);
        this.currentPath += `C ${t1x.toFixed(2)} ${t1y.toFixed(2)}, ${t2x.toFixed(2)} ${t2y.toFixed(2)}, ${tx.toFixed(2)} ${ty.toFixed(2)} `;
    }

    private addCurveTo2(cp2x: number, cp2y: number, x: number, y: number) {
        // v: Uses current point as cp1
        const [t2x, t2y] = this.transformPoint(cp2x, cp2y);
        const [tx, ty] = this.transformPoint(x, y);
        this.currentPath += `S ${t2x.toFixed(2)} ${t2y.toFixed(2)}, ${tx.toFixed(2)} ${ty.toFixed(2)} `;
    }

    private addCurveTo3(cp1x: number, cp1y: number, x: number, y: number) {
        // y: Uses target point as cp2
        const [t1x, t1y] = this.transformPoint(cp1x, cp1y);
        const [tx, ty] = this.transformPoint(x, y);
        this.currentPath += `Q ${t1x.toFixed(2)} ${t1y.toFixed(2)}, ${tx.toFixed(2)} ${ty.toFixed(2)} `;
    }

    private addRect(x: number, y: number, w: number, h: number) {
        const [x1, y1] = this.transformPoint(x, y);
        const [x2, y2] = this.transformPoint(x + w, y + h);
        const top = Math.min(y1, y2);
        const left = Math.min(x1, x2);
        const width = Math.abs(x1 - x2);
        const height = Math.abs(y1 - y2);
        this.currentPath += `M ${left.toFixed(2)} ${top.toFixed(2)} h ${width.toFixed(2)} v ${height.toFixed(2)} h ${(-width).toFixed(2)} Z `;
    }

    private buildPath(ops: unknown, params: unknown) {
        let iterableOps: number[] = [];
        if (ops && typeof ops[Symbol.iterator] === 'function') {
            iterableOps = Array.from(ops);
        } else if (Array.isArray(ops)) {
            iterableOps = ops;
        } else {
            return;
        }
        
        let pIdx = 0;
        for (const op of iterableOps) {
            switch (op) {
                case 1: // MoveTo (m)
                    this.addMoveTo(params[pIdx++], params[pIdx++]);
                    break;
                case 2: // LineTo (l)
                    this.addLineTo(params[pIdx++], params[pIdx++]);
                    break;
                case 3: // CurveTo (c)
                    this.addCurveTo(params[pIdx++], params[pIdx++], params[pIdx++], params[pIdx++], params[pIdx++], params[pIdx++]);
                    break;
                case 4: // CurveTo2 (v)
                    this.addCurveTo2(params[pIdx++], params[pIdx++], params[pIdx++], params[pIdx++]);
                    break;
                case 5: // CurveTo3 (y)
                    this.addCurveTo3(params[pIdx++], params[pIdx++], params[pIdx++], params[pIdx++]);
                    break;
                case 6: // ClosePath (h)
                    this.currentPath += `Z `;
                    break;
                case 7: // Rect (re)
                    this.addRect(params[pIdx++], params[pIdx++], params[pIdx++], params[pIdx++]);
                    break;
            }
        }
    }

    private commitPath(type: 'stroke' | 'fill' | 'both') {
        if (!this.currentPath) return;

        const el: PDFElement = {
            id: crypto.randomUUID(),
            type: 'path',
            content: '', 
            x: 0, 
            y: 0,
            width: 100, 
            height: 100,
            fontSize: 0,
            fontFamily: '',
            fontStyle: 'normal',
            opacity: this.opacity,
            pathData: this.currentPath,
            stroke: (type === 'stroke' || type === 'both') ? this.strokeColor : 'transparent',
            color: (type === 'fill' || type === 'both') ? this.fillColor : 'transparent',
            strokeWidth: this.lineWidth,
            fill: (type === 'fill' || type === 'both')
        };

        this.elements.push(el);
        this.currentPath = ''; 
    }

    private transformPoint(x: number, y: number): [number, number] {
        const [a, b, c, d, e, f] = this.ctm;
        // Matrix Transform: x' = ax + cy + e, y' = bx + dy + f
        const x_tx = a * x + c * y + e;
        const y_tx = b * x + d * y + f;
        
        // Flip Y for Viewport (PDF 0,0 is bottom-left, Canvas 0,0 is top-left)
        return [x_tx, this.viewportHeight - y_tx];
    }

    private async handleImage(name: string) {
        if (!this.page) return;
        
        try {
            // Resolving image from page objects
            const obj: unknown = await new Promise((resolve) => {
                this.page.objs.get(name, (data: unknown) => resolve(data));
            });
            
            if (!obj) return;
            
            let src = '';
            // pdf.js image data can be in different formats
            if (obj.src) {
                src = obj.src;
            } else if (obj.data && obj.width && obj.height) {
                // Convert Uint8ClampedArray to base64 via a temporary canvas
                const canvas = document.createElement('canvas');
                canvas.width = obj.width;
                canvas.height = obj.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    const imageData = new ImageData(obj.data, obj.width, obj.height);
                    ctx.putImageData(imageData, 0, 0);
                    src = canvas.toDataURL();
                }
            } else if (obj instanceof ImageBitmap) {
                const canvas = document.createElement('canvas');
                canvas.width = (obj as ImageBitmap).width;
                canvas.height = (obj as ImageBitmap).height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(obj as ImageBitmap, 0, 0);
                    src = canvas.toDataURL();
                }
            }
            
            if (!src) return;
            
            const [tx, ty] = this.transformPoint(0, 0);
            
            // CTM for image is usually [width 0 0 height x y] or similar
            // We take the current CTM scale
            const width = Math.sqrt(this.ctm[0] * this.ctm[0] + this.ctm[1] * this.ctm[1]);
            const height = Math.sqrt(this.ctm[2] * this.ctm[2] + this.ctm[3] * this.ctm[3]);

            const el: PDFElement = {
                id: crypto.randomUUID(),
                type: 'image',
                x: tx,
                y: ty - height, 
                width: width,
                height: height,
                opacity: this.opacity,
                src: src
            };
            this.elements.push(el);
        } catch (e) {
            console.warn("[PDFVectorParser] image error:", e);
        }
    }

    private handleShowText(glyphs: unknown[], withPositioning: boolean = false) {
        // Concatenate text
        let text = '';
        if (Array.isArray(glyphs)) {
            for (const glyph of glyphs) {
                if (typeof glyph === 'string') text += glyph;
                else if (glyph && typeof glyph === 'object' && glyph.unicode) text += glyph.unicode;
                // If it's a number, it's a spacing adjustment (TJ)
            }
        }

        if (!text.trim()) return;

        // Positioning: Text Matrix (Tm) combined with CTM
        // Consolidated transform:
        const t = this.textMatrix;
        const c = this.ctm;
        
        // Simplified transform for now (needs full matrix multiplication for accuracy)
        const [tx, ty] = this.transformPoint(t[4], t[5]);
        
        // Font Family Resolution
        let mappedFont = 'Helvetica';
        if (this.fontStyles && this.fontStyles[this.fontFamily]) {
            const style = this.fontStyles[this.fontFamily];
            const rawName = style.fontFamily || '';
            if (rawName.toLowerCase().includes('times')) mappedFont = 'Times-Roman';
            else if (rawName.toLowerCase().includes('courier')) mappedFont = 'Courier';
            else if (rawName.toLowerCase().includes('serif')) mappedFont = 'Times-Roman';
        }

        // Font Size Calculation
        const finalFontSize = this.fontSize * Math.sqrt(t[0]*t[0] + t[1]*t[1]) * Math.sqrt(c[0]*c[0] + c[1]*c[1]);

        const el: PDFElement = {
            id: crypto.randomUUID(),
            type: 'text',
            content: text,
            x: tx,
            y: ty - (finalFontSize * 0.8), 
            fontSize: finalFontSize,
            fontFamily: mappedFont,
            color: this.fillColor !== 'transparent' ? this.fillColor : '#000000',
            opacity: this.opacity
        };
        
        this.elements.push(el);
    }

    private rgbToHex(r: number, g: number, b: number): string {
        const toHex = (c: number) => {
            const hex = Math.round(c).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };
        // PDF colors are often 0-255 or 0-1. Normalizing:
        const nr = r > 1 ? r : r * 255;
        const ng = g > 1 ? g : g * 255;
        const nb = b > 1 ? b : b * 255;
        return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
    }
}
