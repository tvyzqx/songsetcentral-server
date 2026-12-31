@echo off
rem Starts the Songvelope server on Windows: double-click it.
chcp 65001 >nul
title Songvelope
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zentrale.ps1" %*
pause
