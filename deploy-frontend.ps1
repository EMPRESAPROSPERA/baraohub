# Shortcut para Deploy Frontend
param (
    [string]$Version = "",
    [ValidateSet("Patch", "Minor", "Major")]
    [string]$Type = "Patch",
    [switch]$DryRun
)

& "$PSScriptRoot\scripts\dev-ops\deploy-frontend.ps1" -Version $Version -Type $Type -DryRun:$DryRun
