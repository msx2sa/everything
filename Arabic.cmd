@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || goto missing
where npm >nul 2>nul || goto missing
node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(Number(major<22 || (major===22 && minor<18)))" || goto missing
if not exist dev\arabic\node_modules\magic-string\package.json (
  call npm --prefix dev\arabic ci --no-audit --no-fund || goto failed
)
node dev\arabic\launch.mjs
if errorlevel 1 goto failed
exit /b 0
:missing
echo Install Node.js 22.18 or newer with npm, then try again.
:failed
pause
exit /b 1
