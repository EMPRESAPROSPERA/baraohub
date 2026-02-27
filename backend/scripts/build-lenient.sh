#!/bin/bash
# Build script that allows TypeScript errors but generates JavaScript
# Used for rapid development iteration

echo "🔨 Building NestJS with lenient TypeScript checking..."
npx tsc --noEmit --skipLibCheck --noImplicitAny false 2>/dev/null || true
npx nest build --webpack 2>&1 | grep -i "successfully\|compiled\|error" | tail -5
echo "✅ Build attempt complete (errors ignored)"
