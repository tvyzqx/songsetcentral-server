@echo off
rem Starts the SongSetCentral server on Windows: double-click it.
chcp 65001 >nul
title SongSetCentral
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zentrale.ps1" %*
pause
