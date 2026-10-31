# Minimal static file server for local testing (no installs needed).
# Usage (from the project folder): powershell -ExecutionPolicy Bypass -File scripts/serve.ps1 [-Port 8090] [-Root <folder>]
#   -Root lets you serve another copy of the game, e.g. the Capacitor build copy:
#   scripts/serve.ps1 -Port 8092 -Root android/app/src/main/assets/public
param([int]$Port = 8080, [string]$Root = '')

$proj = Split-Path $PSScriptRoot -Parent
$root = if ($Root) { [IO.Path]::GetFullPath((Join-Path $proj $Root)) } else { Join-Path $proj 'www' }   # the game folder to serve
$toolsDir = Join-Path $proj 'tools'    # dev-only pages, served at /tools/
$storeDir = Join-Path (Join-Path $proj 'assets') 'store'   # Play Store art written by tools/store.html
$mime = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'
  '.ico' = 'image/x-icon'; '.webp' = 'image/webp'; '.mp3' = 'audio/mpeg'; '.wav' = 'audio/wav'; '.woff2' = 'font/woff2'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
Write-Host "Serving $root at http://localhost:$Port/  (Ctrl+C to stop)"

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $path = [uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if ($path -eq '/') { $path = '/index.html' }
    # /tools/* comes from the tools folder; everything else from www
    $base = $root; $rel = $path
    if ($path.StartsWith('/tools/')) { $base = $toolsDir; $rel = $path.Substring(6) }
    $file = Join-Path $base ($rel -replace '/', '\')
    $full = [IO.Path]::GetFullPath($file)
    $root0 = $root; $root = $base
    $res = $ctx.Response
    $res.Headers.Add('Cache-Control', 'no-store')
    # Dev helper: POST /upload?name=x.png[&dir=icons|store] with a PNG body saves it under www/ (localhost only).
    if ($ctx.Request.HttpMethod -eq 'POST' -and $ctx.Request.Url.AbsolutePath -eq '/upload') {
      $name = [IO.Path]::GetFileName($ctx.Request.QueryString['name'])
      $sub = $ctx.Request.QueryString['dir']; if ($sub -ne 'store') { $sub = 'icons' }
      if ($name -match '^[A-Za-z0-9._-]+\.png$') {
        $dir = if ($sub -eq 'store') { $storeDir } else { Join-Path $root0 'icons' }
        if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
        $ms = New-Object IO.MemoryStream
        $ctx.Request.InputStream.CopyTo($ms)
        [IO.File]::WriteAllBytes((Join-Path $dir $name), $ms.ToArray())
        $msg = [Text.Encoding]::UTF8.GetBytes("saved $sub/$name ($($ms.Length) bytes)")
        $res.OutputStream.Write($msg, 0, $msg.Length)
        Write-Host "SAVE $sub/$name $($ms.Length) bytes"
      } else {
        $res.StatusCode = 400
        $msg = [Text.Encoding]::UTF8.GetBytes("bad name")
        $res.OutputStream.Write($msg, 0, $msg.Length)
      }
      $res.OutputStream.Close()
      $root = $root0
      continue
    }
    if ($full.StartsWith($base, [StringComparison]::OrdinalIgnoreCase) -and (Test-Path $full -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($full)
      $ext = [IO.Path]::GetExtension($full).ToLower()
      $res.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      Write-Host "200 $path"
    } else {
      $res.StatusCode = 404
      $msg = [Text.Encoding]::UTF8.GetBytes("404 Not Found: $path")
      $res.OutputStream.Write($msg, 0, $msg.Length)
      Write-Host "404 $path"
    }
    $res.OutputStream.Close()
    $root = $root0
  } catch {
    Write-Host "ERR $($_.Exception.Message)"
  }
}
