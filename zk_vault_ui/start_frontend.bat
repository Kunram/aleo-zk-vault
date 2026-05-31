@echo off
echo ===========================================
echo Starting Aleo ZK Vault UI
echo ===========================================

REM Add the local node to PATH
set PATH=c:\Users\IDEA\Desktop\works\quantum-vault\node-v22.15.0-win-x64;%PATH%

echo [1/2] Installing dependencies...
call npm install

echo [2/2] Starting development server...
call npm run dev
