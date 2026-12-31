# Test the game on this computer without uploading it. Right-click > Run with PowerShell, then open http://localhost:8124/
$root = $PSScriptRoot
$types = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.svg'='image/svg+xml'; '.png'='image/png'; '.jpeg'='image/jpeg' }
$l = New-Object Net.HttpListener; $l.Prefixes.Add('http://localhost:8124/'); $l.Start(); 'Serving http://localhost:8124/'
while ($l.IsListening) {
  $c = $l.GetContext(); $n = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/'); if (!$n) { $n = 'index.html' }
  $f = Join-Path $root $n
  try {
    if ($n -notmatch '\.\.' -and $types[[IO.Path]::GetExtension($f)] -and (Test-Path -LiteralPath $f -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($f); $c.Response.ContentType = $types[[IO.Path]::GetExtension($f)]; $c.Response.Headers['Cache-Control'] = 'no-store'; $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 }
  } catch {} finally { $c.Response.Close() }
}
