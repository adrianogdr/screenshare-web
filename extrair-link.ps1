param(
  [Parameter(Mandatory = $true)][string]$Log,
  [Parameter(Mandatory = $true)][string]$Out
)

$padrao = 'https://[a-z0-9\-]+\.trycloudflare\.com'
$achado = Select-String -Path $Log -Pattern $padrao | Select-Object -First 1

if ($achado) {
  $url = $achado.Matches[0].Value
  [System.IO.File]::WriteAllText($Out, $url)
  Write-Output $url
  exit 0
}

exit 1