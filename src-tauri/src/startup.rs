#[cfg(target_os = "windows")]
use std::time::{SystemTime, UNIX_EPOCH};
#[cfg(target_os = "windows")]
use winreg::enums::{HKEY_CURRENT_USER, KEY_READ, KEY_SET_VALUE};
#[cfg(target_os = "windows")]
use winreg::{RegKey, RegValue};

#[cfg(target_os = "windows")]
const RUN_SUBKEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
#[cfg(target_os = "windows")]
const STARTUP_APPROVED_SUBKEY: &str =
    r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run";
#[cfg(target_os = "windows")]
const VALUE_NAME: &str = "DO Focus";

/// Returns whether the first byte of a Windows `StartupApproved\Run` binary blob means Enabled.
/// Windows treats `0x02` (and `0x06` for some GPO/system states) as enabled, and `0x03`/`0x07`/odd as disabled.
#[cfg(any(target_os = "windows", test))]
pub fn is_approved_bytes_enabled(bytes: &[u8]) -> bool {
    match bytes.first() {
        Some(&b) => (b & 0x01) == 0,
        None => true,
    }
}

/// Encodes the canonical 12-byte `StartupApproved\Run` `REG_BINARY` value used by Windows 11 Task Manager.
#[cfg(any(target_os = "windows", test))]
pub fn encode_approved_bytes(enabled: bool, filetime_100ns: u64) -> Vec<u8> {
    let mut out = vec![0u8; 12];
    if enabled {
        out[0] = 0x02;
    } else {
        out[0] = 0x03;
        out[4..12].copy_from_slice(&filetime_100ns.to_le_bytes());
    }
    out
}

#[cfg(target_os = "windows")]
fn current_windows_filetime() -> u64 {
    // Seconds between Windows epoch (1601-01-01) and Unix epoch (1970-01-01).
    const EPOCH_DIFF_SECS: u64 = 11_644_473_600;
    let unix = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    (unix.as_secs().saturating_add(EPOCH_DIFF_SECS))
        .saturating_mul(10_000_000)
        .saturating_add((unix.subsec_nanos() / 100) as u64)
}

#[cfg(target_os = "windows")]
fn current_exe_command() -> Result<String, String> {
    let exe = std::env::current_exe().map_err(|e| format!("Failed to resolve executable path: {e}"))?;
    Ok(format!("\"{}\"", exe.display()))
}

/// Ensures `HKCU\...\Run\DO Focus` always exists so Windows Task Manager → Startup apps
/// lists DO Focus permanently (as Enabled or Disabled) instead of hiding it when disabled.
/// Preserves any existing `StartupApproved\Run` choice made by the user in Task Manager.
#[cfg(target_os = "windows")]
pub fn ensure_registered(preferred_enabled: bool) {
    let Ok(cmd) = current_exe_command() else {
        return;
    };
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    if let Ok((run_key, _)) = hkcu.create_subkey(RUN_SUBKEY) {
        let _ = run_key.set_value(VALUE_NAME, &cmd);
    }
    if let Ok((approved_key, _)) = hkcu.create_subkey(STARTUP_APPROVED_SUBKEY) {
        if approved_key.get_raw_value(VALUE_NAME).is_err() {
            let bytes = encode_approved_bytes(preferred_enabled, current_windows_filetime());
            let val = RegValue {
                bytes: bytes.into(),
                vtype: winreg::enums::RegType::REG_BINARY,
            };
            let _ = approved_key.set_raw_value(VALUE_NAME, &val);
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn ensure_registered(_preferred_enabled: bool) {}

/// Reads the live Windows Task Manager Startup status (`Run` presence + `StartupApproved\Run`).
#[cfg(target_os = "windows")]
pub fn is_enabled() -> Result<bool, String> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let run_key = match hkcu.open_subkey_with_flags(RUN_SUBKEY, KEY_READ) {
        Ok(k) => k,
        Err(_) => return Ok(false),
    };
    let run_val: Result<String, _> = run_key.get_value(VALUE_NAME);
    if run_val.is_err() {
        return Ok(false);
    }
    if let Ok(approved_key) = hkcu.open_subkey_with_flags(STARTUP_APPROVED_SUBKEY, KEY_READ) {
        if let Ok(raw) = approved_key.get_raw_value(VALUE_NAME) {
            return Ok(is_approved_bytes_enabled(&raw.bytes));
        }
    }
    Ok(true)
}

/// Toggles startup status by keeping `Run\DO Focus` registered and updating `StartupApproved\Run`
/// so DO Focus remains listed in Task Manager → Startup apps as either Enabled or Disabled.
#[cfg(target_os = "windows")]
pub fn set_enabled(enabled: bool) -> Result<(), String> {
    let cmd = current_exe_command()?;
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let (run_key, _) = hkcu
        .create_subkey_with_flags(RUN_SUBKEY, KEY_READ | KEY_SET_VALUE)
        .map_err(|e| format!("Failed to open Windows Run registry key: {e}"))?;
    run_key
        .set_value(VALUE_NAME, &cmd)
        .map_err(|e| format!("Failed to register startup entry: {e}"))?;

    let (approved_key, _) = hkcu
        .create_subkey_with_flags(STARTUP_APPROVED_SUBKEY, KEY_READ | KEY_SET_VALUE)
        .map_err(|e| format!("Failed to open Windows StartupApproved registry key: {e}"))?;
    let bytes = encode_approved_bytes(enabled, current_windows_filetime());
    let val = RegValue {
        bytes: bytes.into(),
        vtype: winreg::enums::RegType::REG_BINARY,
    };
    approved_key
        .set_raw_value(VALUE_NAME, &val)
        .map_err(|e| format!("Failed to update Windows startup approval state: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encodes_and_decodes_windows_startup_approved_flags() {
        let enabled = encode_approved_bytes(true, 0);
        assert_eq!(enabled.len(), 12);
        assert_eq!(enabled[0], 0x02);
        assert!(is_approved_bytes_enabled(&enabled));

        let ts = 133_798_000_000_000_000u64;
        let disabled = encode_approved_bytes(false, ts);
        assert_eq!(disabled.len(), 12);
        assert_eq!(disabled[0], 0x03);
        assert_eq!(u64::from_le_bytes(disabled[4..12].try_into().unwrap()), ts);
        assert!(!is_approved_bytes_enabled(&disabled));

        // Windows also uses 0x06 (enabled) and 0x07 (disabled)
        assert!(is_approved_bytes_enabled(&[0x06, 0, 0, 0]));
        assert!(!is_approved_bytes_enabled(&[0x07, 0, 0, 0]));
    }
}
