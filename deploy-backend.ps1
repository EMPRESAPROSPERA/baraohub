# Shortcut para Deploy Backend
param (
    [string]$Version = "",
    [ValidateSet("Patch", "Minor", "Major")]
    [string]$Type = "Patch",
    [switch]$DryRun
)

& "$PSScriptRoot\scripts\dev-ops\deploy-backend.ps1" -Version $Version -Type $Type -DryRun:$DryRun
