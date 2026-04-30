$url = 'https://yoypporcaweqdfnaneyn.supabase.co'
$key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlveXBwb3JjYXdlcWRmbmFuZXluIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0ODQzMzQsImV4cCI6MjA4MjA2MDMzNH0.ip71fx0bRj8nCuJ-UxKHXPnAynL7F_RYQBWuJrv9ISw'
$h = @{
    'apikey'        = $key
    'Authorization' = "Bearer $key"
}

Write-Host '============================================' -ForegroundColor White
Write-Host ' Phase 6 — Verifikasi RPC get_platform_stats' -ForegroundColor White
Write-Host '============================================' -ForegroundColor White
Write-Host ''

# Test RPC get_platform_stats (harus bisa diakses anon)
Write-Host '--- RPC get_platform_stats (anon access) ---' -ForegroundColor Cyan
try {
    $rpc = Invoke-RestMethod `
        -Uri "$url/rest/v1/rpc/get_platform_stats" `
        -Headers $h `
        -Method POST `
        -ContentType 'application/json' `
        -Body '{}' `
        -ErrorAction Stop

    Write-Host '[OK] RPC berhasil dipanggil oleh anon!' -ForegroundColor Green
    Write-Host ''
    Write-Host '  Hasil:' -ForegroundColor White
    Write-Host "    total_users        : $($rpc.total_users)" -ForegroundColor Cyan
    Write-Host "    completed_sessions : $($rpc.completed_sessions)" -ForegroundColor Cyan
    Write-Host "    total_activities   : $($rpc.total_activities)" -ForegroundColor Cyan
    Write-Host "    total_volume       : $($rpc.total_volume)" -ForegroundColor Cyan
    Write-Host "    total_bids         : $($rpc.total_bids)" -ForegroundColor Cyan
} catch {
    $status = $_.Exception.Response.StatusCode.value__
    $body   = $_.ErrorDetails.Message
    Write-Host "[FAIL] HTTP $status" -ForegroundColor Red
    Write-Host "       $body" -ForegroundColor DarkRed
}

Write-Host ''

# Test get_admin_platform_stats (masih harus tetap ada)
Write-Host '--- RPC get_admin_platform_stats (masih ada?) ---' -ForegroundColor Cyan
try {
    $rpc2 = Invoke-RestMethod `
        -Uri "$url/rest/v1/rpc/get_admin_platform_stats" `
        -Headers $h `
        -Method POST `
        -ContentType 'application/json' `
        -Body '{}' `
        -ErrorAction Stop

    Write-Host '[OK] Admin RPC masih ada' -ForegroundColor Green
} catch {
    $status = $_.Exception.Response.StatusCode.value__
    $body   = $_.ErrorDetails.Message
    Write-Host "[INFO] HTTP $status - $body" -ForegroundColor Yellow
}

Write-Host ''
Write-Host '============================================' -ForegroundColor White
Write-Host ' SELESAI' -ForegroundColor White
Write-Host '============================================' -ForegroundColor White
