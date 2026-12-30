# Installation Guide

## Supported Platforms

| Platform | Architecture | Installer Wizard | Standalone App |
| --- | --- | --- | --- |
| **Windows 10/11** | x64 (Intel / AMD) | `DO.Focus_1.0.2_x64-setup.exe` (NSIS) · `DO.Focus_1.0.2_x64_en-US.msi` | `DO.Focus_1.0.2_x64-portable.zip` |
| **Windows 11** | ARM64 (Snapdragon / Surface) | `DO.Focus_1.0.2_arm64-setup.exe` (NSIS) · `DO.Focus_1.0.2_arm64_en-US.msi` | `DO.Focus_1.0.2_arm64-portable.zip` |
| **macOS 12+** | Apple Silicon (M1–M4, ARM64) | `DO.Focus_1.0.2_aarch64.dmg` | `DO.Focus_1.0.2_aarch64.app.zip` |

Download all artifacts and `SHA256SUMS.txt` from the [GitHub Releases](https://github.com/shreevv/DO-Focus/releases/latest) page.

## Windows (x64 & ARM64)

1. Run **`DO.Focus_1.0.2_x64-setup.exe`** (or `arm64-setup.exe` on Snapdragon / Surface ARM64 PCs).
2. If Windows Defender SmartScreen shows an "Unknown publisher" prompt (because the open-source binary is unsigned), click **More info → Run anyway**.
3. Launch **DO Focus** from the **DO Focus** desktop shortcut or Start Menu.
4. *(Optional)* Toggle **Launch DO Focus on Windows Startup** inside **Settings** or directly in **Task Manager → Startup apps**.

## macOS (Apple Silicon M1–M4)

1. Open **`DO.Focus_1.0.2_aarch64.dmg`** and drag **DO Focus** into **Applications**.
2. Because this build is not notarized with an Apple Developer ID, right-click **DO Focus.app → Open** on first launch, or run:
   ```bash
   xattr -dr com.apple.quarantine "/Applications/DO Focus.app"
   ```
3. *(Optional)* Toggle **Launch DO Focus on Login** in **Settings**.

## Verify Checksums

```powershell
# Windows (PowerShell)
Get-FileHash ".\DO.Focus_1.0.2_x64-setup.exe" -Algorithm SHA256
```

```bash
# macOS
shasum -a 256 DO.Focus_1.0.2_aarch64.dmg
```
