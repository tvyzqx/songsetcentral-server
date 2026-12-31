@echo off
rem Startet die Songvelope-Zentrale unter Windows: Doppelklick genuegt.
chcp 65001 >nul
title Songvelope-Zentrale
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zentrale.ps1" %*
pause
