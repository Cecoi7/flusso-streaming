# Pubblica Flusso su GitHub con un solo comando.
# Prima crea su github.com un repository VUOTO e PUBBLICO chiamato "flusso-streaming" (senza README).
# Poi, da questa cartella:   powershell -ExecutionPolicy Bypass -File pubblica.ps1 -Utente IL-TUO-NOME-UTENTE
param([Parameter(Mandatory = $true)][string]$Utente)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$url = "https://github.com/$Utente/flusso-streaming.git"
$sito = "https://$Utente.github.io/flusso-streaming/"

# 1) link dell'app nel README (al posto di TUO-UTENTE)
(Get-Content README.md -Raw -Encoding UTF8).Replace('TUO-UTENTE', $Utente) | Set-Content README.md -Encoding UTF8
git config user.email "$Utente@users.noreply.github.com"
git add -A
git commit -m "Link dell'app su GitHub Pages" 2>$null | Out-Null

# 2) invio dei file (si apre una finestra di GitHub: accedi e premi "Authorize")
if (git remote) { git remote set-url origin $url } else { git remote add origin $url }
git push -u origin main

Write-Host ""
Write-Host "Fatto! Ultimo passo su github.com/$Utente/flusso-streaming :" -ForegroundColor Green
Write-Host "  Settings -> Pages -> Branch: main, cartella / (root) -> Save"
Write-Host "Dopo 1-2 minuti l'app e' online su: $sito" -ForegroundColor Cyan
Start-Process "https://github.com/$Utente/flusso-streaming/settings/pages"
