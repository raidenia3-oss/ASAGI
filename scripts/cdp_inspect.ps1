$WsUrl = "ws://localhost:9222/devtools/page/D7CC2A95CB1AEDDC3FBD2A2D610FA3AF"
Add-Type -AssemblyName System.Net.WebSockets
$ws = New-Object System.Net.WebSockets.ClientWebSocket
$cts = New-Object System.Threading.CancellationTokenSource
$tok = $cts.Token
$ws.ConnectAsync([Uri]$WsUrl, $tok).Wait() | Out-Null

function Send-Cdp($Expr) {
  $id = [guid]::NewGuid().ToString("N").Substring(0,8)
  $params = @{ expression = $Expr; returnByValue = $true }
  $msg = @{ id = $id; method = "Runtime.evaluate"; params = $params } | ConvertTo-Json
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($msg)
  $seg = New-Object System.ArraySegment[byte](, $bytes)
  $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $tok).Wait() | Out-Null
  $buf = New-Object byte[] 65536
  $segR = New-Object System.ArraySegment[byte](,$buf)
  $result = $ws.ReceiveAsync($segR, $tok).Result
  $json = [System.Text.Encoding]::UTF8.GetString($buf, 0, $result.Count)
  $json | ConvertFrom-Json
}

Send-Cdp 'true' | Out-Null

Write-Host "=== TÍTULO ==="
$r = Send-Cdp 'document.title'
Write-Host $r.result.result.value

Write-Host "=== URL ==="
$r = Send-Cdp 'window.location.href'
Write-Host $r.result.result.value

Write-Host "=== CAPACITOR ==="
$r = Send-Cdp 'typeof window.Capacitor !== "undefined"'
Write-Host $r.result.result.value

Write-Host "=== PLUGINS ==="
$r = Send-Cdp 'JSON.stringify(Object.keys(window.Capacitor?.Plugins || {}))'
Write-Host $r.result.result.value

Write-Host "=== SECCIÓN ==="
$r = Send-Cdp 'window.state?.activeSection || "?"'
Write-Host $r.result.result.value

Write-Host "=== CEREBRO ==="
$r = Send-Cdp 'window.state?.brain?.mode || "?"'
Write-Host $r.result.result.value

Write-Host "=== BRIDGE ==="
$r = Send-Cdp 'JSON.stringify(window.getBrainBridge?.() || {})'
Write-Host $r.result.result.value

Write-Host "=== MENSAJES ==="
$r = Send-Cdp 'JSON.stringify(window.state?.messages?.slice(0,5) || [])'
Write-Host $r.result.result.value

$ws.Close() | Out-Null
