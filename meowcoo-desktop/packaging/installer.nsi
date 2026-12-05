; MeowCoo (猫猫咕咕) Windows installer.  makensis /INPUTCHARSET UTF8 /DVERSION=x.y.z /DSRCDIR=<PyInstaller folder>
;   /DOUTFILE=<exe> /DICON=<ico> installer.nsi        (packaging/build.py win does this)
; Installs per user (no admin rights): %LOCALAPPDATA%\Programs\MeowCoo by default, any folder the user can write.
; /S /UPDATE /D=<folder> is what the in-app updater runs: silent, same folder, shortcuts left as they are.
; Settings, to-dos and the house live in the user's home folder (~/.desktop_cats*) and are never touched here.

Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
SetCompressorDictSize 64

!ifndef VERSION
  !define VERSION "0.0.0"
!endif
!define APPNAME "猫猫咕咕 MeowCoo"
!define EXE "MeowCoo.exe"
!define UNINST "Uninstall MeowCoo.exe"
!define REGKEY "Software\MeowCoo"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\MeowCoo"
!define RUNKEY "Software\Microsoft\Windows\CurrentVersion\Run"
!define OLDUNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PawPals"   ; the program's old name (7.8.x)

Name "${APPNAME} ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\MeowCoo"
InstallDirRegKey HKCU "${REGKEY}" "InstallDir"
RequestExecutionLevel user
BrandingText "MeowCoo ${VERSION}"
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

!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_ABORTWARNING
!define MUI_COMPONENTSPAGE_SMALLDESC
!define MUI_WELCOMEPAGE_TEXT "将安装 ${APPNAME} ${VERSION}：两只桌面猫猫、待办清单和猫咪小屋。$\r$\n$\r$\n不需要管理员权限，也不需要 Python。以后有新版本时，猫咪会告诉你，点一下就能更新。$\r$\n$\r$\n以前的设置、待办和小屋都会接着用（run.bat 版和旧名字 PawPals 的安装版都一样）。装过 PawPals 安装版的话，会自动把它换成 MeowCoo。"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "现在打开猫猫咕咕"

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

; wait for MeowCoo.exe to end (after an in-app update it is already gone); a manual install asks first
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
      MessageBox MB_OKCANCEL|MB_ICONINFORMATION "猫猫咕咕正在运行，需要先关闭它。$\n$\n点“确定”关闭并继续。" IDOK +2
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

Function DirLeave
  ; a folder with other things in it: install into a MeowCoo subfolder instead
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
      StrCpy $INSTDIR "$INSTDIR\MeowCoo"
      MessageBox MB_OK|MB_ICONINFORMATION "所选文件夹不是空的，将安装到其中的子文件夹：$\n$INSTDIR"
    ${EndIf}
  ${EndIf}
  ; installs without admin rights: the folder must be writable for this user (later updates write there too)
  ClearErrors
  CreateDirectory "$INSTDIR"
  FileOpen $3 "$INSTDIR\.meowcoo-write-test" w
  ${If} ${Errors}
    MessageBox MB_OK|MB_ICONEXCLAMATION "没有权限写入这个文件夹：$\n$INSTDIR$\n$\n请选择自己的文件夹（默认位置就可以）。"
    Abort
  ${EndIf}
  FileClose $3
  Delete "$INSTDIR\.meowcoo-write-test"
FunctionEnd

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "猫猫咕咕需要 64 位 Windows 10 或更高版本。"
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

Section "!猫猫咕咕（必需）" SecMain
  SectionIn RO
  SetShellVarContext current
  !insertmacro CloseRunningApp
  ; (1.0) the same program under its old name (PawPals 7.8.x): quit it, uninstall it quietly (it keeps the data),
  ; and keep 开机自启动 if it was on, now pointing at MeowCoo
  ReadRegStr $6 HKCU "${OLDUNKEY}" "InstallLocation"
  ${If} $6 != ""
  ${AndIf} ${FileExists} "$6\Uninstall PawPals.exe"
    ReadRegStr $7 HKCU "${RUNKEY}" "DesktopCats"
    nsExec::Exec 'taskkill /IM PawPals.exe'
    Sleep 1500
    nsExec::Exec 'taskkill /F /IM PawPals.exe'
    ExecWait '"$6\Uninstall PawPals.exe" /S _?=$6'
    Delete "$6\Uninstall PawPals.exe"
    RMDir "$6"
    ${If} $7 != ""
      WriteRegStr HKCU "${RUNKEY}" "DesktopCats" '"$INSTDIR\${EXE}"'
    ${EndIf}
  ${EndIf}
  SetOutPath "$INSTDIR"
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    RMDir /r "$INSTDIR\_internal"            ; the previous version's libraries: none of them may linger
  ${EndIf}
  File /r "${SRCDIR}\*.*"
  WriteUninstaller "$INSTDIR\${UNINST}"
  WriteRegStr HKCU "${REGKEY}" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "Version" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "Chunxiao Lin"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\${UNINST}"'
  WriteRegStr HKCU "${UNKEY}" "QuietUninstallString" '"$INSTDIR\${UNINST}" /S'
  WriteRegStr HKCU "${UNKEY}" "URLInfoAbout" "https://github.com/Chunxiao-Lin-2023/Claude_space_0/releases"
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" "$0"
SectionEnd

Section "开始菜单快捷方式" SecStart
  SetShellVarContext current
  ${If} $IsUpdate != 1
    CreateShortcut "$SMPROGRAMS\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${EndIf}
SectionEnd

Section "桌面快捷方式" SecDesktop
  SetShellVarContext current
  ${If} $IsUpdate != 1
    CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${EndIf}
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecMain} "猫猫咕咕本体（桌面猫、待办清单、猫咪小屋）。"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecStart} "在开始菜单里放一个“${APPNAME}”。"
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDesktop} "在桌面上放一个快捷方式。"
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Function un.onInit
  StrCpy $IsUpdate 0
FunctionEnd

Section "Uninstall"
  SetShellVarContext current
  !insertmacro CloseRunningApp
  RMDir /r "$INSTDIR\_internal"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\${UNINST}"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${APPNAME}.lnk"
  Delete "$DESKTOP\${APPNAME}.lnk"
  DeleteRegValue HKCU "${RUNKEY}" "DesktopCats"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "${REGKEY}"
SectionEnd
