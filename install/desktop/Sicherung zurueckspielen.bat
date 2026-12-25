@echo off
chcp 65001 >nul
title SongSetCentral-Zentrale: Sicherung zurueckspielen
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zentrale.ps1" restore
pause
