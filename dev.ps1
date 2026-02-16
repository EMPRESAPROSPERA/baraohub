# Shortcut para o ambiente de desenvolvimento
param(
    [switch]$BackOnly,
    [switch]$FrontOnly
)

& "$PSScriptRoot\scripts\dev-ops\dev.ps1" -BackOnly:$BackOnly -FrontOnly:$FrontOnly
