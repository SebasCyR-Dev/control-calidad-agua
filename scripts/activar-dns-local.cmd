@echo off
rem Doble clic: confia en la CA propia y activa el DNS local (Windows pedira permiso).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0dns-local.ps1"
