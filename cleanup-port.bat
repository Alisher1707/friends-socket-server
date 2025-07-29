@echo off
echo Cleaning up port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    taskkill //f //pid %%a >nul 2>&1
)
echo Port 3000 cleaned!