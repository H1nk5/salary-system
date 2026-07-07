@echo off
chcp 65001 >nul
echo ========================================
echo    工资管理系统 - 打包工具
echo ========================================
echo.

:: Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 16+
    pause
    exit /b 1
)

echo [步骤 1/3] 安装前端依赖...
cd /d "%~dp0frontend"
call npm install
if %errorlevel% neq 0 (
    echo [错误] 依赖安装失败
    pause
    exit /b 1
)

echo [步骤 2/3] 构建前端...
call npm run build
if %errorlevel% neq 0 (
    echo [错误] 前端构建失败
    pause
    exit /b 1
)

echo [步骤 3/3] 打包为 exe...
call npx electron-builder --win --config electron-builder.yml
if %errorlevel% neq 0 (
    echo [错误] 打包失败
    pause
    exit /b 1
)

echo.
echo ========================================
echo    打包完成！
echo ========================================
echo.
echo  安装包位置: %~dp0frontend\release\
echo.
echo  正在复制到桌面...
copy /Y "%~dp0frontend\release\*.exe" "%USERPROFILE%\Desktop\" 2>nul
if %errorlevel% equ 0 (
    echo  已复制到桌面！
) else (
    echo  复制失败，请手动从 release 目录复制
)
echo.
pause
