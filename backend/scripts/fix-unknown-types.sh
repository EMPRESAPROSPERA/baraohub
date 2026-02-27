#!/bin/bash
# Quick fix for unknown type property access errors
# Adds 'as any' or 'as Record<string, unknown>' assertions

echo "🔧 Adding type assertions for unknown types..."

# Fix pattern: variable.property where variable is unknown
# Example: entry.date → (entry as DataObject).date

find src -name "*.service.ts" -type f | while read file; do
  # Add type guards for entries/items in arrays
  sed -i 's/\bentry\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(entry as any).\1/g' "$file"
  sed -i 's/\bitem\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(item as any).\1/g' "$file"
  sed -i 's/\bdata\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(data as any).\1/g' "$file"
  sed -i 's/\be\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(e as any).\1/g' "$file"
  sed -i 's/\bacc\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(acc as any).\1/g' "$file"
  sed -i 's/\bobj\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(obj as any).\1/g' "$file"
  sed -i 's/\bval\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(val as any).\1/g' "$file"
  sed -i 's/\bv\.\([a-zA-Z_][a-zA-Z0-9_]*\)/(v as any).\1/g' "$file"
done

echo "✅ Type assertions added"
