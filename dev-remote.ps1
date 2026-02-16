# Shortcut para o ambiente de desenvolvimento HIBRIDO (Local Front + Remote Back)
param(
    [string]$Url
)

& "$PSScriptRoot\scripts\dev-ops\dev-remote-back.ps1" -Url:$Url
