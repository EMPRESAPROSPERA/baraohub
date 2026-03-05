#!/bin/bash

###############################################################################
# Architecture Validation Script
#
# Validates that the codebase follows architectural principles:
# 1. No relative imports in backend (all use @/ alias)
# 2. No circular dependencies
# 3. Core layer has no dependencies on modules
# 4. All modules have index.ts barrel exports
#
# Usage: ./scripts/validate-architecture.sh [--fix]
###############################################################################

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend/src"
FRONTEND_DIR="$PROJECT_ROOT/src"

echo "🏛️  Architecture Validation Starting..."
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

FAILURES=0
WARNINGS=0

###############################################################################
# 1. Check for relative imports in backend (should all be @/)
###############################################################################

echo "1️⃣  Checking backend import paths..."

RELATIVE_IMPORTS=$(grep -r "from ['\"][.][.]/[.]*['\"]" "$BACKEND_DIR" --include="*.ts" 2>/dev/null | wc -l)

if [ "$RELATIVE_IMPORTS" -gt 0 ]; then
    echo -e "${RED}❌ Found $RELATIVE_IMPORTS relative imports in backend (should use @/)${NC}"
    grep -r "from ['\"][.][.]/[.]*['\"]" "$BACKEND_DIR" --include="*.ts" | head -5
    FAILURES=$((FAILURES + 1))
else
    echo -e "${GREEN}✅ No relative imports in backend (all use @/ alias)${NC}"
fi

###############################################################################
# 2. Check for circular dependencies
###############################################################################

echo ""
echo "2️⃣  Checking for circular dependencies..."

# Check backend for cycles
BACKEND_CYCLES=$(npx madge --extensions ts "$BACKEND_DIR" 2>&1 | grep -c "Circular" || true)

if [ "$BACKEND_CYCLES" -gt 0 ]; then
    echo -e "${RED}❌ Found circular dependencies in backend${NC}"
    npx madge --extensions ts "$BACKEND_DIR" 2>&1 | grep "Circular" || true
    FAILURES=$((FAILURES + 1))
else
    echo -e "${GREEN}✅ No circular dependencies in backend${NC}"
fi

###############################################################################
# 3. Verify all backend modules have index.ts
###############################################################################

echo ""
echo "3️⃣  Checking for index.ts barrel exports in backend modules..."

MODULES=$(find "$BACKEND_DIR" -maxdepth 1 -type d ! -name "." | sort)
MISSING_INDEX=0

for module in $MODULES; do
    module_name=$(basename "$module")
    if [ ! -f "$module/index.ts" ]; then
        echo -e "${YELLOW}⚠️  Missing $module_name/index.ts${NC}"
        MISSING_INDEX=$((MISSING_INDEX + 1))
    fi
done

if [ "$MISSING_INDEX" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Warning: $MISSING_INDEX modules missing index.ts${NC}"
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✅ All backend modules have index.ts${NC}"
fi

###############################################################################
# 4. Check core layer imports (should not import from modules)
###############################################################################

echo ""
echo "4️⃣  Checking core layer dependencies..."

CORE_IMPORTS=$(grep -r "from ['\"]@/modules/" "$FRONTEND_DIR/core" --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l || true)

if [ "$CORE_IMPORTS" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Core layer importing from modules ($CORE_IMPORTS instances)${NC}"
    grep -r "from ['\"]@/modules/" "$FRONTEND_DIR/core" --include="*.ts" --include="*.tsx" 2>/dev/null | head -3
    WARNINGS=$((WARNINGS + 1))
else
    echo -e "${GREEN}✅ Core layer has no dependencies on modules${NC}"
fi

###############################################################################
# Summary
###############################################################################

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ "$FAILURES" -gt 0 ]; then
    echo -e "${RED}❌ Architecture validation FAILED ($FAILURES critical issues)${NC}"
    exit 1
elif [ "$WARNINGS" -gt 0 ]; then
    echo -e "${YELLOW}⚠️  Architecture validation PASSED with $WARNINGS warnings${NC}"
    exit 0
else
    echo -e "${GREEN}✅ Architecture validation PASSED (all checks OK)${NC}"
    exit 0
fi
