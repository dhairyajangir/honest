param(
    [Parameter(Mandatory = $true, Position = 0)]
    [ValidateSet('pulse', 'status')]
    [string]$Command,

    [Parameter(Position = 1)]
    [string]$Pattern = '',

    [Parameter()]
    [string]$StopFile = ''
)

$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class HonestCapsLedNative {
    public const byte VK_CAPITAL = 0x14;
    public const byte SCAN_CAPITAL = 0x45;
    public const uint KEYEVENTF_EXTENDEDKEY = 0x0001;
    public const uint KEYEVENTF_KEYUP = 0x0002;

    [DllImport("user32.dll")]
    public static extern short GetKeyState(int nVirtKey);

    [DllImport("user32.dll")]
    public static extern short GetAsyncKeyState(int vKey);

    [DllImport("user32.dll")]
    public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    public static bool IsCapsLockOn() {
        return (GetKeyState(VK_CAPITAL) & 0x0001) != 0;
    }

    public static bool AnyModifierHeld() {
        int[] vks = new int[] { 0x10, 0x11, 0x12, 0x5B, 0x5C }; // Shift, Ctrl, Alt, LWin, RWin
        foreach (int vk in vks) {
            if ((GetAsyncKeyState(vk) & 0x8000) != 0) {
                return true;
            }
        }
        return false;
    }

    public static void ToggleCapsLock() {
        keybd_event(VK_CAPITAL, SCAN_CAPITAL, KEYEVENTF_EXTENDEDKEY, UIntPtr.Zero);
        keybd_event(VK_CAPITAL, SCAN_CAPITAL, KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP, UIntPtr.Zero);
    }
}
"@

function Test-Stopped {
    if ($StopFile -and (Test-Path -LiteralPath $StopFile)) {
        return $true
    }
    return $false
}

function Sleep-Interruptible {
    param([int]$TotalMs)
    $elapsed = 0
    while ($elapsed -lt $TotalMs) {
        if (Test-Stopped) {
            throw [System.OperationCanceledException]::new('LED pulse stopped')
        }
        $chunk = [Math]::Min(15, $TotalMs - $elapsed)
        Start-Sleep -Milliseconds $chunk
        $elapsed += $chunk
    }
}

function Set-CapsLockState {
    param([bool]$TargetOn)
    $current = [HonestCapsLedNative]::IsCapsLockOn()
    if ($current -ne $TargetOn) {
        [HonestCapsLedNative]::ToggleCapsLock()
        Start-Sleep -Milliseconds 12
    }
}

if ($Command -eq 'status') {
    if ([HonestCapsLedNative]::IsCapsLockOn()) {
        Write-Output 'on'
    } else {
        Write-Output 'off'
    }
    exit 0
}

if (-not $Pattern) {
    Write-Error 'Pattern is required for pulse command'
    exit 1
}

$BASELINE_MS = 120
$SHORT_ON_MS = 110
$SHORT_OFF_MS = 110
$LONG_ON_MS = 450
$LONG_OFF_MS = 120
$GROUP_GAP_MS = 450
$FINAL_OFF_MS = 200

$initialState = [HonestCapsLedNative]::IsCapsLockOn()

try {
    # Wait briefly if user is still releasing Ctrl+Shift+L
    $waited = 0
    while ([HonestCapsLedNative]::AnyModifierHeld() -and $waited -lt 600) {
        if (Test-Stopped) {
            throw [System.OperationCanceledException]::new('LED pulse stopped')
        }
        Start-Sleep -Milliseconds 20
        $waited += 20
    }

    Set-CapsLockState -TargetOn $false
    Sleep-Interruptible -TotalMs $BASELINE_MS

    if ($Pattern -match '^long:(\d+)$') {
        $count = [int]$Matches[1]
        if ($count -lt 1 -or $count -gt 10) {
            throw "Invalid long pulse count: $count"
        }
        for ($i = 0; $i -lt $count; $i++) {
            Set-CapsLockState -TargetOn $true
            Sleep-Interruptible -TotalMs $LONG_ON_MS
            Set-CapsLockState -TargetOn $false
            if ($i -lt ($count - 1)) {
                Sleep-Interruptible -TotalMs $LONG_OFF_MS
            }
        }
    } else {
        $parts = $Pattern.Split(',')
        for ($g = 0; $g -lt $parts.Length; $g++) {
            $count = 0
            if (-not [int]::TryParse($parts[$g].Trim(), [ref]$count) -or $count -lt 1 -or $count -gt 20) {
                throw "Invalid pulse group '$($parts[$g])' in pattern '$Pattern'"
            }
            for ($i = 0; $i -lt $count; $i++) {
                Set-CapsLockState -TargetOn $true
                Sleep-Interruptible -TotalMs $SHORT_ON_MS
                Set-CapsLockState -TargetOn $false
                if ($i -lt ($count - 1)) {
                    Sleep-Interruptible -TotalMs $SHORT_OFF_MS
                }
            }
            if ($g -lt ($parts.Length - 1)) {
                Sleep-Interruptible -TotalMs $GROUP_GAP_MS
            }
        }
    }

    Sleep-Interruptible -TotalMs $FINAL_OFF_MS
} catch [System.OperationCanceledException] {
    # Cleanly interrupted via StopFile; finally block restores initial Caps Lock state
    exit 0
} finally {
    try {
        Set-CapsLockState -TargetOn $initialState
    } catch {
        # Best effort restore
    }
}
