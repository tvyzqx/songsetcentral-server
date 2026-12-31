@echo off
chcp 65001 >nul
title Songvelope-Zentrale: Sicherung zurueckspielen
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zentrale.ps1" restore
pause
