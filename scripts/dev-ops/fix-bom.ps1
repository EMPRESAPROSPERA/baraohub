# Script to remove BOM from CreateDofLoteDialogRefactored.tsx
$filePath = "D:/github/barao/baron-uni-nexus/src/modules/erp-lumber/estoque/components/dof/CreateDofLoteDialogRefactored.tsx"

Write-Host "Reading file..."
$content = Get-Content $filePath -Raw -Encoding UTF8

# Remove BOM if present
if ($content.StartsWith([char]0xFEFF)) {
    Write-Host "BOM detected, removing..."
    $content = $content.Substring(1)
}

# Also remove the visible BOM characters if they exist
$content = $content -replace '^ï»¿', ''

Write-Host "Writing file without BOM..."
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($filePath, $content, $utf8NoBom)

Write-Host "Done! File has been fixed."
