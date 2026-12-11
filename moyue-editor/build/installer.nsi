; 阅 Windows installer (NSIS 3, Unicode)
;  • choose the install folder (default: Program Files\MoyueEditor); a previous install location is remembered
;  • components: program, Start menu shortcut, desktop shortcut, Explorer "Open with" / right-click entries
;  • silent in-place update used by the in-app updater:  Setup.exe /S /UPDATE /D=<folder>
;    (waits for the running editor to exit, replaces the program files, starts the editor again)
; Build:  makensis -DVERSION=1.1.0 -DSRCDIR=<packaged app folder> -DOUTFILE=<setup.exe> installer.nsi

Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
SetCompressorDictSize 64

!ifndef VERSION
  !define VERSION "1.0.0"
!endif
!define APPNAME "阅"
!define APPNAME_EN "Yue"
!define OLDNAME "墨阅编辑器"   ; name used up to 1.1.x — its shortcuts are replaced on upgrade
!define EXE "MoyueEditor.exe"
!define UNINST "Uninstall MoyueEditor.exe"
!define REGKEY "Software\MoyueEditor"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\MoyueEditor"
!define PROGID "MoyueEditor.Document"

Name "${APPNAME} ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$PROGRAMFILES64\MoyueEditor"
InstallDirRegKey HKLM "${REGKEY}" "InstallDir"
RequestExecutionLevel admin
BrandingText "${APPNAME_EN} ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=2052 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=2052 "FileDescription" "${APPNAME} 安装程序"
VIAddVersionKey /LANG=2052 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "LegalCopyright" "Chunxiao Lin"

!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!include "x64.nsh"

!macro AssocExt EXT
  WriteRegStr HKLM "Software\Classes\.${EXT}\OpenWithProgids" "${PROGID}" ""
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\SupportedTypes" ".${EXT}" ""
  ; per-user copy written by older versions' "add to Explorer" menu (often pointing at a portable copy)
  DeleteRegValue HKCU "Software\Classes\.${EXT}\OpenWithProgids" "${PROGID}"
!macroend
!macro UnAssocExt EXT
  DeleteRegValue HKLM "Software\Classes\.${EXT}\OpenWithProgids" "${PROGID}"
!macroend

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_COMPONENTSPAGE_SMALLDESC
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "运行 ${APPNAME}"
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchUnelevated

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

Var IsUpdate

; ------------------------------------------------------------------ helpers
; start the editor as the normal (non-admin) user: drag-and-drop from Explorer does not work in elevated windows
Function LaunchUnelevated
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
FunctionEnd

; wait (up to ~15 s) for a running editor to exit, then close it if it is still there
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
      MessageBox MB_OKCANCEL|MB_ICONINFORMATION "${APPNAME} 正在运行，安装前需要关闭它。$\n$\n未保存的文本文件会在下次启动时自动恢复。点“确定”关闭并继续。" IDOK +2
      Abort
      nsExec::Exec 'taskkill /IM ${EXE}'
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
      StrCpy $INSTDIR "$INSTDIR\MoyueEditor"
      MessageBox MB_OK|MB_ICONINFORMATION "所选文件夹不是空的，将安装到其中的子文件夹：$\n$INSTDIR"
    ${EndIf}
  ${EndIf}
FunctionEnd

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "${APPNAME} 需要 64 位 Windows 10 或更高版本。"
    Abort
  ${EndIf}
  SetRegView 64
  StrCpy $IsUpdate 0
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/UPDATE" $R1
  ${IfNot} ${Errors}
    StrCpy $IsUpdate 1
  ${EndIf}
FunctionEnd

; ------------------------------------------------------------------ sections
Section "!${APPNAME}（必需）" SecMain
  SectionIn RO
  SetShellVarContext all
  !insertmacro CloseRunningApp
  SetOutPath "$INSTDIR"
  ; replace the program files completely (user data lives in %APPDATA%\MoyueEditor and is not touched)
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    RMDir /r "$INSTDIR\resources"
    RMDir /r "$INSTDIR\locales"
    ; runtime files of the previous version (a newer Electron may drop or rename some): removed, then copied fresh
    Delete "$INSTDIR\*.dll"
    Delete "$INSTDIR\*.pak"
    Delete "$INSTDIR\*.bin"
    Delete "$INSTDIR\*.dat"
    Delete "$INSTDIR\vk_swiftshader_icd.json"
    Delete "$INSTDIR\LICENSE*"
    Delete "$INSTDIR\version"
    Delete "$INSTDIR\README.txt"
  ${EndIf}
  File /r "${SRCDIR}/*.*"
  WriteUninstaller "$INSTDIR\${UNINST}"
  WriteRegStr HKLM "${REGKEY}" "InstallDir" "$INSTDIR"
  WriteRegStr HKLM "${REGKEY}" "Version" "${VERSION}"
  WriteRegStr HKLM "${UNKEY}" "DisplayName" "${APPNAME} (${APPNAME_EN})"
  ; renamed from 墨阅编辑器: move existing shortcuts to the new name
  ${If} ${FileExists} "$SMPROGRAMS\${OLDNAME}.lnk"
    Delete "$SMPROGRAMS\${OLDNAME}.lnk"
    CreateShortcut "$SMPROGRAMS\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${EndIf}
  ${If} ${FileExists} "$DESKTOP\${OLDNAME}.lnk"
    Delete "$DESKTOP\${OLDNAME}.lnk"
    CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${EndIf}
  WriteRegStr HKLM "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNKEY}" "Publisher" "Chunxiao Lin"
  WriteRegStr HKLM "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNKEY}" "UninstallString" '"$INSTDIR\${UNINST}"'
  WriteRegStr HKLM "${UNKEY}" "QuietUninstallString" '"$INSTDIR\${UNINST}" /S'
  WriteRegStr HKLM "${UNKEY}" "URLInfoAbout" "https://github.com/Chunxiao-Lin-2023/Claude_space_0/releases"
  WriteRegDWORD HKLM "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKLM "${UNKEY}" "EstimatedSize" "$0"
SectionEnd

Section "开始菜单快捷方式" SecStart
  SetShellVarContext all
  CreateShortcut "$SMPROGRAMS\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
SectionEnd

Section "桌面快捷方式" SecDesktop
  SetShellVarContext all
  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
SectionEnd

Section "右键菜单“用“阅”打开”和“打开方式”" SecShell
  ; remove per-user registrations from older versions / portable copies: they override these machine-wide
  ; entries, show up as extra "阅 / 墨阅编辑器" items in "Open with" and keep the old 墨 icon on files
  DeleteRegKey HKCU "Software\Classes\*\shell\MoyueEditor"
  DeleteRegKey HKCU "Software\Classes\Directory\shell\MoyueEditor"
  DeleteRegKey HKCU "Software\Classes\${PROGID}"
  DeleteRegKey HKCU "Software\Classes\Applications\${EXE}"
  WriteRegStr HKLM "Software\Classes\*\shell\MoyueEditor" "" "用“阅”打开"
  WriteRegStr HKLM "Software\Classes\*\shell\MoyueEditor" "Icon" '"$INSTDIR\${EXE}",0'
  WriteRegStr HKLM "Software\Classes\*\shell\MoyueEditor\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKLM "Software\Classes\Directory\shell\MoyueEditor" "" "用“阅”打开文件夹"
  WriteRegStr HKLM "Software\Classes\Directory\shell\MoyueEditor" "Icon" '"$INSTDIR\${EXE}",0'
  WriteRegStr HKLM "Software\Classes\Directory\shell\MoyueEditor\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKLM "Software\Classes\${PROGID}" "" "“阅”文档"
  WriteRegStr HKLM "Software\Classes\${PROGID}\DefaultIcon" "" '"$INSTDIR\${EXE}",0'
  WriteRegStr HKLM "Software\Classes\${PROGID}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}" "FriendlyAppName" "${APPNAME}"
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\DefaultIcon" "" '"$INSTDIR\${EXE}",0'
  WriteRegStr HKLM "Software\Classes\Applications\${EXE}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  !insertmacro AssocExt pdf
  !insertmacro AssocExt txt
  !insertmacro AssocExt log
  !insertmacro AssocExt md
  !insertmacro AssocExt markdown
  !insertmacro AssocExt csv
  !insertmacro AssocExt json
  !insertmacro AssocExt yaml
  !insertmacro AssocExt yml
  !insertmacro AssocExt xml
  !insertmacro AssocExt ini
  !insertmacro AssocExt py
  !insertmacro AssocExt c
  !insertmacro AssocExt h
  !insertmacro AssocExt cpp
  !insertmacro AssocExt hpp
  !insertmacro AssocExt v
  !insertmacro AssocExt vh
  !insertmacro AssocExt sv
  !insertmacro AssocExt svh
  !insertmacro AssocExt vhd
  !insertmacro AssocExt vhdl
  !insertmacro AssocExt tcl
  !insertmacro AssocExt xdc
  !insertmacro AssocExt sdc
  !insertmacro AssocExt coe
  !insertmacro AssocExt mem
  !insertmacro AssocExt m
  !insertmacro AssocExt sh
  !insertmacro AssocExt bat
  !insertmacro AssocExt tex
  !insertmacro AssocExt docx
  !insertmacro AssocExt xlsx
  !insertmacro AssocExt epub
  !insertmacro AssocExt mobi
  !insertmacro AssocExt azw3
  !insertmacro AssocExt fb2
  !insertmacro AssocExt cbz
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

; the program name and icon changed (墨阅编辑器 → 阅): drop Explorer's cached name and refresh the icon cache
Section "-refresh"
  DeleteRegValue HKCU "Software\Classes\Local Settings\Software\Microsoft\Windows\Shell\MuiCache" "$INSTDIR\${EXE}.FriendlyAppName"
  DeleteRegValue HKCU "Software\Classes\Local Settings\Software\Microsoft\Windows\Shell\MuiCache" "$INSTDIR\${EXE}.ApplicationCompany"
  ${If} ${FileExists} "$WINDIR\Sysnative\ie4uinit.exe"
    nsExec::Exec '"$WINDIR\Sysnative\ie4uinit.exe" -show'
    Pop $0
  ${ElseIf} ${FileExists} "$SYSDIR\ie4uinit.exe"
    nsExec::Exec '"$SYSDIR\ie4uinit.exe" -show'
    Pop $0
  ${EndIf}
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0x1000, p 0, p 0)'
SectionEnd

; silent update: start the editor again when done
Section "-relaunch"
  ${If} $IsUpdate == 1
    Call LaunchUnelevated
  ${EndIf}
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecMain} "程序文件。用户设置、最近文件和未保存内容的恢复数据保存在 %APPDATA%\MoyueEditor，更新时不会改动。"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecStart} "在开始菜单中添加快捷方式。"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDesktop} "在桌面添加快捷方式。"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecShell} "任意文件右键出现“用“阅”打开”；PDF、代码、Markdown 等文件的“打开方式”中出现阅（勾选“始终使用此应用”即可设为默认程序）。"
!insertmacro MUI_FUNCTION_DESCRIPTION_END

; ------------------------------------------------------------------ uninstall
Function un.onInit
  SetRegView 64
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  StrCpy $IsUpdate 0
  !insertmacro CloseRunningApp
  Delete "$SMPROGRAMS\${APPNAME}.lnk"
  Delete "$DESKTOP\${APPNAME}.lnk"
  DeleteRegKey HKLM "Software\Classes\*\shell\MoyueEditor"
  DeleteRegKey HKLM "Software\Classes\Directory\shell\MoyueEditor"
  DeleteRegKey HKLM "Software\Classes\${PROGID}"
  DeleteRegKey HKLM "Software\Classes\Applications\${EXE}"
  !insertmacro UnAssocExt pdf
  !insertmacro UnAssocExt txt
  !insertmacro UnAssocExt log
  !insertmacro UnAssocExt md
  !insertmacro UnAssocExt markdown
  !insertmacro UnAssocExt csv
  !insertmacro UnAssocExt json
  !insertmacro UnAssocExt yaml
  !insertmacro UnAssocExt yml
  !insertmacro UnAssocExt xml
  !insertmacro UnAssocExt ini
  !insertmacro UnAssocExt py
  !insertmacro UnAssocExt c
  !insertmacro UnAssocExt h
  !insertmacro UnAssocExt cpp
  !insertmacro UnAssocExt hpp
  !insertmacro UnAssocExt v
  !insertmacro UnAssocExt vh
  !insertmacro UnAssocExt sv
  !insertmacro UnAssocExt svh
  !insertmacro UnAssocExt vhd
  !insertmacro UnAssocExt vhdl
  !insertmacro UnAssocExt tcl
  !insertmacro UnAssocExt xdc
  !insertmacro UnAssocExt sdc
  !insertmacro UnAssocExt coe
  !insertmacro UnAssocExt mem
  !insertmacro UnAssocExt m
  !insertmacro UnAssocExt sh
  !insertmacro UnAssocExt bat
  !insertmacro UnAssocExt tex
  !insertmacro UnAssocExt docx
  !insertmacro UnAssocExt xlsx
  !insertmacro UnAssocExt epub
  !insertmacro UnAssocExt mobi
  !insertmacro UnAssocExt azw3
  !insertmacro UnAssocExt fb2
  !insertmacro UnAssocExt cbz
  DeleteRegKey HKLM "${UNKEY}"
  DeleteRegKey HKLM "${REGKEY}"
  ; only our own files: never remove the folder wholesale (the user may have chosen an existing folder)
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\*.json"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\README.txt"
  Delete "$INSTDIR\version"
  Delete "$INSTDIR\${UNINST}"
  RMDir "$INSTDIR"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
