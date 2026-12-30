; DO Focus — NSIS lifecycle hooks for reliable Windows Task Manager Startup apps registration.
; Keeps HKCU\...\Run\DO Focus registered after install so Task Manager always lists DO Focus
; (Disabled by default via StartupApproved\Run on fresh install; existing user choice is preserved on upgrade).

!macro NSIS_HOOK_POSTINSTALL
  ClearErrors
  ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "DO Focus"
  ${If} $0 == ""
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "DO Focus" '"$INSTDIR\do-focus.exe"'
    ; Default state: Disabled (0x03) until user enables it in Settings or Task Manager.
    WriteRegBin HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "DO Focus" 030000000000000000000000
  ${Else}
    ; Upgrade path: refresh executable path without overwriting user's StartupApproved choice.
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "DO Focus" '"$INSTDIR\do-focus.exe"'
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "DO Focus"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "DO Focus"
  Delete "$SMSTARTUP\DO Focus.lnk"
!macroend
