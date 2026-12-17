; DeskZones Windows installer (NSIS 3, Unicode) — per-user install, no administrator rights needed
;  • choose the install folder (default: %LOCALAPPDATA%\Programs\DeskZones); a previous location is remembered
;  • components: program, Start menu shortcut, desktop shortcut, start with Windows
;  • silent in-place update used by the in-app updater:  Setup.exe /S /UPDATE /D=<folder>
;    (waits for DeskZones to exit, replaces the program, keeps the shortcut/autostart choices, starts it again)
;  • zones, settings (%APPDATA%\DeskZones) and the zone folders (%USERPROFILE%\DeskZones) are never touched
; Build:  makensis -DVERSION=1.0.0 -DEXEFILE=<DeskZones.exe> -DOUTFILE=<setup.exe> installer.nsi

Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma

!ifndef VERSION
  !define VERSION "1.0.0"
!endif
!define APPNAME "DeskZones"
!define EXE "DeskZones.exe"
!define UNINST "Uninstall DeskZones.exe"
!define REGKEY "Software\DeskZones"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\DeskZones"
!define RUNKEY "Software\Microsoft\Windows\CurrentVersion\Run"

Name "${APPNAME} ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\DeskZones"
InstallDirRegKey HKCU "${REGKEY}" "InstallDir"
RequestExecutionLevel user
BrandingText "${APPNAME} ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1033 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=1033 "FileDescription" "${APPNAME} Setup"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "Chunxiao Lin"

!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_COMPONENTSPAGE_SMALLDESC
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchApp

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE DirLeave
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "English"

LangString S_Main     ${LANG_SIMPCHINESE} "DeskZones（必需）"
LangString S_Main     ${LANG_ENGLISH}     "DeskZones (required)"
LangString S_Menu     ${LANG_SIMPCHINESE} "开始菜单快捷方式"
LangString S_Menu     ${LANG_ENGLISH}     "Start menu shortcut"
LangString S_Desk     ${LANG_SIMPCHINESE} "桌面快捷方式"
LangString S_Desk     ${LANG_ENGLISH}     "Desktop shortcut"
LangString S_Auto     ${LANG_SIMPCHINESE} "开机自动启动"
LangString S_Auto     ${LANG_ENGLISH}     "Start with Windows"
LangString D_Main     ${LANG_SIMPCHINESE} "程序本体。分区、设置和分区文件夹里的文件都不会被改动。"
LangString D_Main     ${LANG_ENGLISH}     "The program. Your zones, settings and the files in zone folders are not touched."
LangString D_Menu     ${LANG_SIMPCHINESE} "在开始菜单里添加 DeskZones。"
LangString D_Menu     ${LANG_ENGLISH}     "Add DeskZones to the Start menu."
LangString D_Desk     ${LANG_SIMPCHINESE} "在桌面上添加快捷方式。"
LangString D_Desk     ${LANG_ENGLISH}     "Add a shortcut to the desktop."
LangString D_Auto     ${LANG_SIMPCHINESE} "登录 Windows 后自动显示桌面分区。"
LangString D_Auto     ${LANG_ENGLISH}     "Show your zones automatically after signing in."
LangString M_Running  ${LANG_SIMPCHINESE} "DeskZones 正在运行，安装前需要关闭它（分区布局会自动保存）。$\n$\n点“确定”关闭并继续。"
LangString M_Running  ${LANG_ENGLISH}     "DeskZones is running and has to be closed first (your zone layout is saved).$\n$\nClick OK to close it and continue."
LangString M_NotEmpty ${LANG_SIMPCHINESE} "所选文件夹不是空的，将安装到其中的子文件夹："
LangString M_NotEmpty ${LANG_ENGLISH}     "The chosen folder is not empty, DeskZones will be installed in a subfolder:"
LangString M_NeedNet  ${LANG_SIMPCHINESE} "DeskZones 需要 .NET Framework 4.x（Windows 10 / 11 自带）。"
LangString M_NeedNet  ${LANG_ENGLISH}     "DeskZones needs .NET Framework 4.x (built into Windows 10 / 11)."

Var IsUpdate

; ------------------------------------------------------------------ helpers
Function LaunchApp
  Exec '"$INSTDIR\${EXE}"'
FunctionEnd

; wait (up to ~15 s) for a running DeskZones to exit, then close it if it is still there
!macro CloseRunningApp
  StrCpy $1 0
  ${Do}
    nsExec::Exec 'cmd /c tasklist /NH /FI "IMAGENAME eq ${EXE}" | find /I "${EXE}"'
    Pop $0
    ${If} $0 != 0
      ${Break}
    ${EndIf}
    ${If} $1 == 0
    ${AndIf} $IsUpdate != 1
    ${AndIfNot} ${Silent}
      MessageBox MB_OKCANCEL|MB_ICONINFORMATION "$(M_Running)" IDOK +2
      Abort
      nsExec::Exec 'taskkill /F /IM ${EXE}'
    ${EndIf}
    IntOp $1 $1 + 1
    ${If} $1 > 30
      nsExec::Exec 'taskkill /F /IM ${EXE}'
      Sleep 800
      ${Break}
    ${EndIf}
    Sleep 500
  ${Loop}
!macroend

; never install straight into a non-empty folder that is not ours (uninstall/update would touch its files)
Function DirLeave
  ${If} ${FileExists} "$INSTDIR\*.*"
  ${AndIfNot} ${FileExists} "$INSTDIR\${EXE}"
    FindFirst $0 $1 "$INSTDIR\*.*"
    StrCpy $2 0
    ${DoWhile} $1 != ""
      ${If} $1 != "."
      ${AndIf} $1 != ".."
        StrCpy $2 1
      ${EndIf}
      FindNext $0 $1
    ${Loop}
    FindClose $0
    ${If} $2 == 1
      StrCpy $INSTDIR "$INSTDIR\DeskZones"
      MessageBox MB_OK|MB_ICONINFORMATION "$(M_NotEmpty)$\n$INSTDIR"
    ${EndIf}
  ${EndIf}
FunctionEnd

Function .onInit
  ; .NET Framework 4.x (Release key exists on every 4.5+ install)
  ReadRegDWORD $0 HKLM "SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full" "Release"
  ${If} $0 == ""
    MessageBox MB_ICONSTOP "$(M_NeedNet)"
    Abort
  ${EndIf}
  StrCpy $IsUpdate 0
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/UPDATE" $R1
  ${IfNot} ${Errors}
    StrCpy $IsUpdate 1
  ${EndIf}
FunctionEnd

; ------------------------------------------------------------------ sections
Section "!$(S_Main)" SecMain
  SectionIn RO
  SetShellVarContext current
  !insertmacro CloseRunningApp
  SetOutPath "$INSTDIR"
  File "/oname=${EXE}" "${EXEFILE}"
  File "icon.ico"
  WriteUninstaller "$INSTDIR\${UNINST}"

  WriteRegStr HKCU "${REGKEY}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "Version" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "DeskZones"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "Chunxiao Lin"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\${UNINST}"'
  WriteRegStr HKCU "${UNKEY}" "QuietUninstallString" '"$INSTDIR\${UNINST}" /S'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" "$0"

  ; an update keeps an existing "Start with Windows" entry pointing at this copy
  ReadRegStr $0 HKCU "${RUNKEY}" "DeskZones"
  ${If} $0 != ""
    WriteRegStr HKCU "${RUNKEY}" "DeskZones" '"$INSTDIR\${EXE}"'
  ${EndIf}
SectionEnd

Section "$(S_Menu)" SecMenu
  ${If} $IsUpdate != 1
    SetShellVarContext current
    CreateShortcut "$SMPROGRAMS\DeskZones.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${EndIf}
SectionEnd

Section /o "$(S_Desk)" SecDesk
  ${If} $IsUpdate != 1
    SetShellVarContext current
    CreateShortcut "$DESKTOP\DeskZones.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${EndIf}
SectionEnd

Section "$(S_Auto)" SecAuto
  ${If} $IsUpdate != 1
    WriteRegStr HKCU "${RUNKEY}" "DeskZones" '"$INSTDIR\${EXE}"'
  ${EndIf}
SectionEnd

; an in-app update starts DeskZones again when it is done
Section "-Relaunch"
  ${If} $IsUpdate == 1
    Exec '"$INSTDIR\${EXE}"'
  ${EndIf}
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecMain} "$(D_Main)"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecMenu} "$(D_Menu)"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDesk} "$(D_Desk)"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecAuto} "$(D_Auto)"
!insertmacro MUI_FUNCTION_DESCRIPTION_END

; ------------------------------------------------------------------ uninstall
Section "Uninstall"
  SetShellVarContext current
  StrCpy $IsUpdate 1
  nsExec::Exec 'taskkill /F /IM ${EXE}'
  !insertmacro CloseRunningApp
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\icon.ico"
  Delete "$INSTDIR\${UNINST}"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\DeskZones.lnk"
  Delete "$DESKTOP\DeskZones.lnk"
  ReadRegStr $0 HKCU "${RUNKEY}" "DeskZones"
  ${If} $0 != ""
    DeleteRegValue HKCU "${RUNKEY}" "DeskZones"
  ${EndIf}
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "${REGKEY}"
SectionEnd
