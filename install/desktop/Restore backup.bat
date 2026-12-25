@echo off
chcp 65001 >nul
title SongSetCentral: restore a backup
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zentrale.ps1" restore
pause
