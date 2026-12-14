# Wi-Fi diagnosis - READ ONLY.
# This script changes no setting on the computer or the router and installs nothing.
# It writes one report file to the Desktop and opens it in Notepad.

$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$stamp   = Get-Date -Format 'yyyyMMdd-HHmm'
$desktop = [Environment]::GetFolderPath('Desktop')
$report  = Join-Path $desktop "wifi-report-$stamp.txt"
Start-Transcript -Path $report -Force | Out-Null

function Section($title) {
    Write-Host ""
    Write-Host ("=" * 70)
    Write-Host "== $title"
    Write-Host ("=" * 70)
}

function Ping-Stats($target, $count) {
    $p = New-Object System.Net.NetworkInformation.Ping
    $times = @(); $lost = 0
    for ($i = 0; $i -lt $count; $i++) {
        try {
            $r = $p.Send($target, 2000)
            if ($r.Status -eq 'Success') { $times += [int]$r.RoundtripTime } else { $lost++ }
        } catch { $lost++ }
        Start-Sleep -Milliseconds 200
    }
    if ($times.Count -eq 0) {
        return [pscustomobject]@{Target=$target; Sent=$count; LossPct=100; MinMs='-'; AvgMs='-'; MaxMs='-'; JitterMs='-'}
    }
    $jit = 0
    if ($times.Count -gt 1) {
        $d = for ($i = 1; $i -lt $times.Count; $i++) { [math]::Abs($times[$i] - $times[$i-1]) }
        $jit = [math]::Round(($d | Measure-Object -Average).Average, 1)
    }
    $m = $times | Measure-Object -Minimum -Maximum -Average
    [pscustomobject]@{
        Target = $target; Sent = $count
        LossPct = [math]::Round(100 * $lost / $count, 1)
        MinMs = $m.Minimum; AvgMs = [math]::Round($m.Average, 1); MaxMs = $m.Maximum; JitterMs = $jit
    }
}

Write-Host "Wi-Fi diagnosis report  -  $(Get-Date)"
Write-Host "Read-only. Nothing was changed."

# ---------------------------------------------------------------- 1
Section "1. SYSTEM, ADAPTER, NETWORK, GATEWAY"
$os = Get-CimInstance Win32_OperatingSystem
Write-Host "OS: $($os.Caption)  version $($os.Version)  build $($os.BuildNumber)"
Write-Host "Computer model: $((Get-CimInstance Win32_ComputerSystem).Manufacturer) $((Get-CimInstance Win32_ComputerSystem).Model)"

$wifi = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' -and ($_.PhysicalMediaType -match '802\.11' -or $_.InterfaceDescription -match 'Wi-?Fi|Wireless|WLAN|802\.11') } | Select-Object -First 1
$all  = Get-NetAdapter | Where-Object Status -eq 'Up'
Write-Host ""
Write-Host "Active adapters:"
$all | Format-Table Name, InterfaceDescription, LinkSpeed, MacAddress -AutoSize | Out-String -Width 200 | Write-Host

if (-not $wifi) { Write-Host "!! No active Wi-Fi adapter found. Is the computer on cable?" ; $wifi = $all | Select-Object -First 1 }

$cfg = Get-NetIPConfiguration -InterfaceIndex $wifi.ifIndex
$ipv4 = ($cfg.IPv4Address | Select-Object -First 1)
$gw = ($cfg.IPv4DefaultGateway | Select-Object -First 1).NextHop
Write-Host "Adapter used: $($wifi.Name) - $($wifi.InterfaceDescription)"
Write-Host "Driver: $($wifi.DriverProvider) $($wifi.DriverVersionString)  date $($wifi.DriverDate)"
Write-Host "My IP: $($ipv4.IPAddress)/$($ipv4.PrefixLength)"
Write-Host "Default gateway (router): $gw"
Write-Host "DNS servers: $(($cfg.DNSServer | Where-Object AddressFamily -eq 2).ServerAddresses -join ', ')"
Write-Host ""
Write-Host "--- netsh wlan show interfaces ---"
netsh wlan show interfaces | Out-String | Write-Host
Write-Host "--- Wi-Fi card capabilities (netsh wlan show drivers) ---"
netsh wlan show drivers | Select-String -Pattern 'Driver|Vendor|Version|Radio types|Radio Types|Wireless Display|802.11' | Out-String | Write-Host
try {
    Write-Host "--- Adapter power management ---"
    Get-NetAdapterPowerManagement -Name $wifi.Name -ErrorAction Stop | Format-List AllowComputerToTurnOffDevice, SelectiveSuspend, DeviceSleepOnDisconnect | Out-String | Write-Host
} catch { Write-Host "(power management info needs admin - skipped)" }

# ---------------------------------------------------------------- 3 (done before speed test so the line is idle)
Section "3. BACKGROUND INTERNET USE (measured over 15 seconds, before the speed test)"
$s1 = Get-NetAdapterStatistics -Name $wifi.Name
Start-Sleep -Seconds 15
$s2 = Get-NetAdapterStatistics -Name $wifi.Name
$rx = [math]::Round(($s2.ReceivedBytes - $s1.ReceivedBytes) * 8 / 15 / 1e6, 2)
$tx = [math]::Round(($s2.SentBytes - $s1.SentBytes) * 8 / 15 / 1e6, 2)
Write-Host "Background traffic on this computer while idle: download $rx Mbps, upload $tx Mbps"
Write-Host ""
Write-Host "Programs with the most open internet connections right now:"
$conns = Get-NetTCPConnection -State Established -ErrorAction SilentlyContinue |
    Where-Object { $_.RemoteAddress -notmatch '^(127\.|::1|0\.0\.0\.0)' }
$conns | Group-Object OwningProcess | Sort-Object Count -Descending | Select-Object -First 15 | ForEach-Object {
    $proc = Get-Process -Id $_.Name -ErrorAction SilentlyContinue
    [pscustomobject]@{ Program = if ($proc) { $proc.ProcessName } else { "PID $($_.Name)" }; Connections = $_.Count; PID = $_.Name }
} | Format-Table -AutoSize | Out-String | Write-Host

Write-Host "Known heavy background apps that are running:"
$heavy = 'OneDrive','Dropbox','GoogleDriveFS','googledrivesync','Steam','steamwebhelper','EpicGamesLauncher','Battle.net','qbittorrent','uTorrent','BitTorrent','Transmission','IDMan','Teams','ms-teams','Zoom','iCloudDrive','iCloudServices','Backblaze','bztransmit','MEGAsync','EADesktop','UbisoftConnect','Origin','Spotify','Discord'
$found = Get-Process -ErrorAction SilentlyContinue | Where-Object { $heavy -contains $_.ProcessName } | Select-Object -ExpandProperty ProcessName -Unique
if ($found) { $found | ForEach-Object { Write-Host "  - $_" } } else { Write-Host "  (none of the usual ones)" }
Write-Host ""
Write-Host "Windows Update service: $((Get-Service wuauserv -ErrorAction SilentlyContinue).Status)"
try {
    $do = Get-DeliveryOptimizationStatus -ErrorAction Stop | Where-Object Status -ne 'Complete'
    if ($do) { Write-Host "Windows downloads in progress (Delivery Optimization):"; $do | Format-Table FileSize, PercentPeerCaching, Status -AutoSize | Out-String | Write-Host }
    else { Write-Host "No Windows update downloads in progress." }
} catch { Write-Host "(Delivery Optimization status not available)" }

# ---------------------------------------------------------------- 2
Section "2. SPEED TEST (Cloudflare speed servers, no install)"
Add-Type -AssemblyName System.Net.Http
$client = New-Object System.Net.Http.HttpClient
$client.Timeout = [TimeSpan]::FromSeconds(120)

function Download-Mbps($bytesEach, $streams) {
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $tasks = 1..$streams | ForEach-Object { $client.GetByteArrayAsync("https://speed.cloudflare.com/__down?bytes=$bytesEach") }
    [Threading.Tasks.Task]::WaitAll([Threading.Tasks.Task[]]$tasks)
    $sw.Stop()
    $total = ($tasks | ForEach-Object { $_.Result.Length } | Measure-Object -Sum).Sum
    [math]::Round($total * 8 / 1e6 / $sw.Elapsed.TotalSeconds, 1)
}
function Upload-Mbps($bytesEach, $streams) {
    $buf = New-Object byte[] $bytesEach
    (New-Object Random).NextBytes($buf)
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $tasks = 1..$streams | ForEach-Object { $client.PostAsync("https://speed.cloudflare.com/__up", (New-Object System.Net.Http.ByteArrayContent(,$buf))) }
    [Threading.Tasks.Task]::WaitAll([Threading.Tasks.Task[]]$tasks)
    $sw.Stop()
    [math]::Round($bytesEach * $streams * 8 / 1e6 / $sw.Elapsed.TotalSeconds, 1)
}
function Pick-Size($mbps) {
    # aim for about 8 seconds across 4 streams, between 2 MB and 60 MB per stream
    $b = [int64]($mbps * 1e6 / 8 * 8 / 4)
    [int64][math]::Max(2000000, [math]::Min(60000000, $b))
}

try {
    $probe = Download-Mbps 5000000 1
    $size = Pick-Size $probe
    $d = @(); 1..3 | ForEach-Object { $d += Download-Mbps $size 4 }
    Write-Host "Download runs (Mbps): $($d -join ', ')   -> best $(($d | Measure-Object -Maximum).Maximum)"
} catch { Write-Host "Download test failed: $($_.Exception.Message)" }
try {
    $uprobe = Upload-Mbps 2000000 1
    $usize = Pick-Size $uprobe
    $u = @(); 1..3 | ForEach-Object { $u += Upload-Mbps $usize 4 }
    Write-Host "Upload runs (Mbps):   $($u -join ', ')   -> best $(($u | Measure-Object -Maximum).Maximum)"
} catch { Write-Host "Upload test failed: $($_.Exception.Message)" }

Write-Host ""
Write-Host "Ping (30 each). Router ping shows Wi-Fi quality; internet ping shows the line:"
$pings = @()
if ($gw) { $pings += Ping-Stats $gw 30 }
$pings += Ping-Stats '1.1.1.1' 30
$pings += Ping-Stats '8.8.8.8' 30
$pings | Format-Table -AutoSize | Out-String | Write-Host

# ---------------------------------------------------------------- 4
Section "4. NEARBY WI-FI NETWORKS"
$scan = netsh wlan show networks mode=bssid | Out-String
if ($scan -match 'location') {
    Write-Host "!! Windows blocked the scan because Location access is off for desktop apps."
}
Write-Host $scan

Write-Host "--- Summary: networks per channel (strongest signal per access point) ---"
$rows = @(); $ssid = ''; $sig = $null
foreach ($line in ($scan -split "`r?`n")) {
    if ($line -match '^SSID \d+ : (.*)$') { $ssid = $matches[1].Trim(); if (-not $ssid) { $ssid = '(hidden)' } }
    elseif ($line -match '^\s+Signal\s+: (\d+)%') { $sig = [int]$matches[1] }
    elseif ($line -match '^\s+Band\s+: (.*)$') { $band = $matches[1].Trim() }
    elseif ($line -match '^\s+Channel\s+: (\d+)') {
        $ch = [int]$matches[1]
        if (-not $band) { $band = if ($ch -le 14) { '2.4 GHz' } else { '5 GHz' } }
        $rows += [pscustomobject]@{ SSID = $ssid; Channel = $ch; Band = $band; Signal = $sig }
        $band = $null
    }
}
if ($rows) {
    $rows | Sort-Object Band, Channel, Signal -Descending | Format-Table -AutoSize | Out-String -Width 200 | Write-Host
    $rows | Group-Object Channel | Sort-Object { [int]$_.Name } | ForEach-Object {
        Write-Host ("Channel {0,3}: {1} access point(s)" -f $_.Name, $_.Count)
    }
}

# ---------------------------------------------------------------- 5
Section "5. DEVICES ON THE NETWORK"
if ($ipv4 -and $ipv4.PrefixLength -ge 16) {
    $base = ($ipv4.IPAddress -split '\.')[0..2] -join '.'
    Write-Host "Pinging $base.1 - $base.254 to wake up the device list..."
    $tasks = 1..254 | ForEach-Object { (New-Object System.Net.NetworkInformation.Ping).SendPingAsync("$base.$_", 1000) }
    try { [Threading.Tasks.Task]::WaitAll([Threading.Tasks.Task[]]$tasks) } catch {}
    $alive = @{}
    for ($i = 0; $i -lt 254; $i++) {
        if ($tasks[$i].Status -eq 'RanToCompletion' -and $tasks[$i].Result.Status -eq 'Success') { $alive["$base.$($i+1)"] = $true }
    }
    Start-Sleep -Seconds 2
}
$myMac = ($wifi.MacAddress -replace '-', ':').ToUpper()
Get-NetNeighbor -InterfaceIndex $wifi.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.LinkLayerAddress -and $_.LinkLayerAddress -notmatch '^(00-00-00-00-00-00|FF-FF-FF-FF-FF-FF|01-00-5E)' -and $_.State -ne 'Unreachable' -and $_.IPAddress -notmatch '\.255$' } |
    Sort-Object { [version]$_.IPAddress } |
    ForEach-Object {
        $name = ''
        try { $name = ([System.Net.Dns]::GetHostEntry($_.IPAddress)).HostName } catch {}
        [pscustomobject]@{
            IP = $_.IPAddress
            MAC = ($_.LinkLayerAddress -replace '-', ':').ToUpper()
            Name = $name
            AnsweredPing = [bool]$alive[$_.IPAddress]
            Note = if ($_.IPAddress -eq $gw) { 'ROUTER' } else { '' }
        }
    } | Format-Table -AutoSize | Out-String -Width 200 | Write-Host
Write-Host "This computer: $($ipv4.IPAddress)  $myMac"

Section "END"
Write-Host "Report saved to: $report"
Stop-Transcript | Out-Null
Start-Process notepad.exe $report
