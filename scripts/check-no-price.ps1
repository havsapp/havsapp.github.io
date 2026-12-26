param(
    [string[]]$Paths = @()
)

# Chan viec lo gia ban tren website/tai lieu cong khai. Gia ban chi trao doi
# rieng qua Zalo/email, khong hien thi tren bat ky trang/tai lieu cong khai nao.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

$patterns = @(
    @{ Name = "VND amount"; Regex = '(?i)(?<![\d.,])\d[\d.,]*\s*(?:\u0111|\u20ab|vnd|\u0111\u1ed3ng)\b' },
    @{ Name = "JSON-LD price"; Regex = '(?i)"price"\s*:\s*"?[1-9]\d*' },
    @{ Name = "Short amount"; Regex = '(?i)\b\d+(?:[.,]\d+)?\s*(?:k|ngh\u00ecn|tri\u1ec7u)\b' },
    @{ Name = "Thousands amount"; Regex = '(?<![\d.,])\d{1,3}(?:\.\d{3}){2,}(?![\d.,])' }
)

$extensions = @(".html", ".htm", ".md", ".txt", ".js", ".json", ".css", ".xml")
$targets = if ($Paths.Count -gt 0) { $Paths } else { @($root) }
$files = New-Object System.Collections.Generic.List[System.IO.FileInfo]
foreach ($target in $targets) {
    if (Test-Path -LiteralPath $target -PathType Container) {
        Get-ChildItem -LiteralPath $target -Recurse -File |
            Where-Object {
                $_.FullName -notmatch '\\(\.git|node_modules)\\' -and
                $extensions -contains $_.Extension.ToLowerInvariant()
            } |
            ForEach-Object { $files.Add($_) }
    } elseif (Test-Path -LiteralPath $target -PathType Leaf) {
        $files.Add((Get-Item -LiteralPath $target))
    }
}

$hits = New-Object System.Collections.Generic.List[string]
foreach ($file in $files) {
    $rel = $file.FullName
    if ($rel.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $rel = $rel.Substring($root.Length).TrimStart('\', '/')
    }
    $lines = @(Get-Content -LiteralPath $file.FullName -Encoding UTF8 -ErrorAction SilentlyContinue)
    if ($lines.Count -eq 0) { continue }
    for ($i = 0; $i -lt $lines.Count; $i++) {
        $line = [string]$lines[$i]
        foreach ($p in $patterns) {
            if ([regex]::IsMatch($line, $p.Regex)) {
                $hits.Add("${rel}:$($i + 1): [$($p.Name)] $($line.Trim())")
                break
            }
        }
    }
}

if ($hits.Count -gt 0) {
    Write-Host "FAIL: found public price disclosure in $($hits.Count) line(s):"
    $hits | ForEach-Object { Write-Host "  $_" }
    Write-Host "Remove the price from public website pages/docs. Prices are shared privately via Zalo/email only."
    exit 1
}

Write-Host "OK: no public price disclosure in $($files.Count) checked file(s)."
exit 0
