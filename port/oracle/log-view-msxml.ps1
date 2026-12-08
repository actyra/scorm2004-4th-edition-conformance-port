# The log view's reference (scripts/log-view-golden.ts): each log file in a folder transformed as IE's XML
# viewer did, by MSXML through COM (Msxml2.DOMDocument, async off, the parser's defaults: white space not
# preserved), with the stylesheet its xml-stylesheet instruction names, resolved against the log's folder.
# Done with MSXML 3.0 and 6.0. Writes <out.json>: for each file in name order, MSXML 3.0's output or its parse
# error, and whether MSXML 6.0 gave the same.
#   pwsh -NoProfile -File oracle/log-view-msxml.ps1 <folder> <out.json>
param([string]$Dir, [string]$Out)
$ErrorActionPreference = "Stop"

function Invoke-Msxml([string]$Version, [string]$Path) {
  $xml = New-Object -ComObject ("Msxml2.DOMDocument." + $Version)
  $xml.async = $false
  if (-not $xml.load($Path)) {
    $e = $xml.parseError
    return @{ error = ("" + $e.reason).Trim() + " (line " + $e.line + ", column " + $e.linepos + ")" }
  }
  $pi = $xml.childNodes | Where-Object { $_.nodeName -eq "xml-stylesheet" } | Select-Object -First 1
  $href = [regex]::Match($pi.data, 'href="([^"]*)"').Groups[1].Value
  $xsl = New-Object -ComObject ("Msxml2.DOMDocument." + $Version)
  $xsl.async = $false
  if (-not $xsl.load((Join-Path (Split-Path $Path) $href))) { return @{ error = "the stylesheet did not load: " + $xsl.parseError.reason } }
  return @{ html = $xml.transformNode($xsl) }
}

$results = @()
foreach ($f in Get-ChildItem -Path $Dir -Filter *.xml | Sort-Object Name) {
  $three = Invoke-Msxml "3.0" $f.FullName
  $six = Invoke-Msxml "6.0" $f.FullName
  $same = ($three.html -eq $six.html) -and ($three.error -eq $six.error)
  $r = [ordered]@{ file = $f.Name; msxml6Same = $same }
  if ($three.ContainsKey("html")) { $r.html = $three.html } else { $r.error = $three.error }
  $results += [pscustomobject]$r
}
$json = ConvertTo-Json -InputObject @($results) -Depth 4
[System.IO.File]::WriteAllText($Out, $json, (New-Object System.Text.UTF8Encoding($false)))
