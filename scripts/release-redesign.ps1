# Gated release of the 11-tab redesign. Scheduled for 05:00 (Cairo). It publishes ONLY if every check passes and the
# exact commit has been approved (scripts\REDESIGN_READY.txt holds that commit's id). Otherwise it pushes nothing.
#   powershell -File scripts\release-redesign.ps1            real run (only inside 04:55-07:30)
#   powershell -File scripts\release-redesign.ps1 -DryRun    runs every check, pushes nothing
param([string]$Branch = "redesign-2026-11-30", [switch]$DryRun)
$ErrorActionPreference = "Continue"
$repo = "D:\POSYSTEM\pos-app"
$log = Join-Path $repo "scripts\release-redesign.log"
$tenants = @("089591ae-3a36-4432-8b78-cf2f3ad4cb87", "edd47b48-0a92-4f87-bb77-f2bb0c309ab3")   # Kaivo, Food Zone (read-only checks)
function Log($m) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $m" | Tee-Object -FilePath $log -Append }
function Stop-Release($why) { Log "NOT RELEASED: $why  (nothing was pushed)"; exit 1 }
function Run-Gate($name, $cmd) {
  Log "gate: $name ..."
  $out = Invoke-Expression "$cmd 2>&1"
  $code = $LASTEXITCODE
  $out | Select-Object -Last 4 | ForEach-Object { Log "   $_" }
  if ($code -ne 0) { Stop-Release "gate failed: $name (exit $code)" }
}

Set-Location $repo
Log "=== redesign release run started (DryRun=$DryRun) ==="
$now = Get-Date; $minutes = $now.Hour * 60 + $now.Minute
if (-not $DryRun -and ($minutes -lt (4 * 60 + 55) -or $minutes -gt (7 * 60 + 30))) { Stop-Release "outside the 04:55-07:30 window (it is $($now.ToString('HH:mm')))" }

git fetch origin 2>&1 | ForEach-Object { Log "fetch: $_" }
git rev-parse --verify $Branch 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { Stop-Release "branch $Branch not found" }
git merge-base --is-ancestor origin/main $Branch
if ($LASTEXITCODE -ne 0) { Stop-Release "$Branch is not a clean fast-forward of origin/main (main has moved)" }
$head = (git rev-parse $Branch).Trim()
$ready = Join-Path $repo "scripts\REDESIGN_READY.txt"
if (-not (Test-Path $ready)) { Stop-Release "no approval file ($ready): the build was not signed off" }
$approved = (Get-Content $ready -Raw).Trim().Split()[0]
if ($approved -ne $head) { Stop-Release "the approved commit ($approved) is not the branch head ($head): something changed after sign-off" }
git checkout $Branch 2>&1 | ForEach-Object { Log "checkout: $_" }
if ((git status --porcelain --untracked-files=no)) { Stop-Release "working tree has uncommitted changes" }

# every check, nothing skipped
Get-ChildItem "$repo\src\ledger.*.test.mjs" | ForEach-Object { Run-Gate "ledger $($_.Name)" "node --no-warnings $($_.FullName)" }
Run-Gate "customers import logic" "node --no-warnings src\customers\importLogic.test.mjs"
Run-Gate "customers Excel round trip (real .xlsx)" "node --no-warnings scripts\test-customers-excel.mjs"
foreach ($t in $tenants) { Run-Gate "money numbers $t" "node scripts\check-numbers.js $t --gate" }
Run-Gate "no label or button lost" "node scripts\check-no-label-lost.js origin/main"
Run-Gate "same stored records (no data touched)" "node scripts\check-storage-keys.js origin/main"
Run-Gate "production build" "npx.cmd --yes next build"

# a fresh read-only copy of every restaurant's data to this computer, before anything goes live
Run-Gate "backup (read-only copy of all restaurants)" "node --env-file=.env.local scripts\export-backup.js"

if ($DryRun) { git push --dry-run origin ${Branch}:main 2>&1 | ForEach-Object { Log "dry-run: $_" }; Log "DRY RUN OK - every check passed; would publish $head"; exit 0 }

git push origin ${Branch}:main 2>&1 | ForEach-Object { Log "push: $_" }
if ($LASTEXITCODE -ne 0) { Stop-Release "push failed" }
Log "PUSHED $head to origin/main - Vercel is building."

# wait for the new build to be the one customers get, then look at the live pages
$local = (Get-ChildItem "$repo\.next\static\chunks\app\t\[tenantId\]" -Filter "page-*.js" -ErrorAction SilentlyContinue | Select-Object -First 1).Name
$gb = "https://posystem-steel.vercel.app/t/1e9da9de-1e02-4376-a6cf-4433a62bedf1"
$live = $false
for ($i = 0; $i -lt 90 -and -not $live; $i++) {
  Start-Sleep -Seconds 30
  try { $html = (Invoke-WebRequest -Uri $gb -UseBasicParsing -TimeoutSec 30).Content; if ($local -and $html.Contains($local)) { $live = $true } } catch { }
}
if (-not $live) { Log "WARNING: the new build was not seen live after 45 minutes (Vercel can be slow). Nothing is broken by that; check Vercel." }
foreach ($url in @($gb, "https://posystem-steel.vercel.app/admin/login", "https://posystem-steel.vercel.app/t/089591ae-3a36-4432-8b78-cf2f3ad4cb87")) {
  try { $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 30; Log "health $url -> HTTP $($r.StatusCode)" } catch { Log "health $url -> FAILED: $($_.Exception.Message)" }
}
Log "TO ROLL BACK: in Vercel promote the previous deployment, or run: git revert --no-edit $head ; git push origin main"
Log "=== redesign release run finished ==="
