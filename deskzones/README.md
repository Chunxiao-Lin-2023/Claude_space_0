# DeskZones

A "desktop fences" style organizer for Windows: translucent zones on the desktop, each showing a folder.

## Install

Download `DeskZones-Setup-<version>.exe` from the newest `deskzones-v*` release of this repository and run it.
It installs for the current user (no administrator rights), lets you choose the folder, and can add a
Start menu shortcut, a desktop shortcut and "Start with Windows".

Updates: tray icon → **Check for updates...** (it also checks once a day). An installed copy updates in place
and restarts by itself. Zones, settings (`%APPDATA%\DeskZones`) and zone folders (`%USERPROFILE%\DeskZones`)
are never touched by installing, updating or uninstalling.

## Build from source

`build.bat` (uses `csc.exe` from .NET Framework 4.x, built into Windows 10/11). C# 5 only.

## Release

Bump `AppInfo.Version` and the `Assembly*Version` attributes in `Updater.cs`, add a section to `CHANGELOG.md`,
and push to `main`. The `deskzones` workflow builds the exe on Windows, packs the NSIS installer, tests
install / update / uninstall on Windows, and publishes the release `deskzones-v<version>`.
