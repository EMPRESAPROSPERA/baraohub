# Shortcut Unificado para Deploy
param (
    [string]$Version = "",
    [ValidateSet("Patch", "Minor", "Major")]
    [string]$Type = "Patch",
    [switch]$DryRun,
    [ValidateSet("Front", "Back", "Full")]
    [string]$Target = "Full"
)

switch ($Target) {
    "Front" { & "$PSScriptRoot\scripts\dev-ops\deploy-frontend.ps1" -Version $Version -Type $Type -DryRun:$DryRun }
    "Back"  { & "$PSScriptRoot\scripts\dev-ops\deploy-backend.ps1" -Version $Version -Type $Type -DryRun:$DryRun }
    "Full"  { & "$PSScriptRoot\scripts\dev-ops\deploy.ps1" -Version $Version -Type $Type -DryRun:$DryRun }
}
