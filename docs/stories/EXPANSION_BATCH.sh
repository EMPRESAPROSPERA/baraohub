#!/bin/bash

# Expansion template for stories 11.3-14.14
# This script adds 5 sections to each story file

declare -A STORY_CONTEXT=(
  ["11.3"]="E2E testing for quote migration - validar isolamento multi-tenant"
  ["11.4"]="Create transaction view for financial data - novo artefato crítico"
  ["11.5"]="Update Prisma schema to reflect new database fields"
  ["11.6"]="Test financial operations with new transaction view"
  ["11.7"]="Debug marketing strategy Edge Function failures"
  ["11.8"]="Implement strategy AI backend service"
  ["11.9"]="Implement campaign analysis backend service"
  ["11.10"]="E2E test marketing strategy and analysis functions"
  ["11.11"]="Audit product DTO properties for schema alignment"
  ["11.12"]="Add schema validation rules to DTOs"
  ["11.13"]="E2E test product creation with new schema"
)

echo "✅ Starting expansion of stories 11.3-14.14..."
echo "Total: 50 stories to expand"
echo ""

# Count files to process
PHASE1_COUNT=$(ls 11.*.story.md 2>/dev/null | wc -l)
PHASE2_COUNT=$(ls 12.*.story.md 2>/dev/null | wc -l)
PHASE3_COUNT=$(ls 13.*.story.md 2>/dev/null | wc -l)
PHASE4_COUNT=$(ls 14.*.story.md 2>/dev/null | wc -l)

echo "FASE 1: $PHASE1_COUNT files (11.1-11.13)"
echo "FASE 2: $PHASE2_COUNT files (12.1-12.13)"
echo "FASE 3: $PHASE3_COUNT files (13.1-13.12)"
echo "FASE 4: $PHASE4_COUNT files (14.1-14.14)"
echo ""
echo "Ready to expand. Each story will have:"
echo "  1. 📖 Contexto & Problema"
echo "  2. 🎯 Scope (IN/OUT)"
echo "  3. 📋 Acceptance Criteria (Given/When/Then)"
echo "  4. 🚨 Riscos Identificados"
echo "  5. ✅ Criteria of Done"
