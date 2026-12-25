@echo off
rem Startet die SongSetCentral-Zentrale unter Windows: Doppelklick genuegt.
chcp 65001 >nul
title SongSetCentral-Zentrale
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zentrale.ps1" %*
pause
