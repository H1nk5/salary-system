@echo off
chcp 65001 >nul
echo ========================================
echo    工资管理系统 - 一键启动
echo ========================================
echo.

:: Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 16+
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

echo [步骤 1/4] 检查后端依赖...
cd /d "%~dp0backend"
if not exist "node_modules" (
    echo 正在安装后端依赖，请稍候...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 后端依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo 后端依赖已存在，跳过安装
)
cd ..

echo [步骤 2/4] 检查前端依赖...
cd /d "%~dp0frontend"
if not exist "node_modules" (
    echo 正在安装前端依赖，请稍候...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 前端依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo 前端依赖已存在，跳过安装
)
cd ..

echo [步骤 3/4] 启动后端服务...
start "工资管理后端 - http://localhost:3001" cmd /k "cd /d %~dp0backend && node server.js"
timeout /t 3 /nobreak >nul

echo [步骤 4/4] 启动前端服务...
start "工资管理前端 - http://localhost:5173" cmd /k "cd /d %~dp0frontend && npm run dev"
timeout /t 5 /nobreak >nul

echo.
echo ========================================
echo    启动完成！
echo ========================================
echo.
echo  后端地址: http://localhost:3001
echo  前端地址: http://localhost:5173
echo.
echo  请在浏览器中打开: http://localhost:5173
echo.
echo  提示: 关闭此窗口不会停止服务
echo  如需停止服务，请关闭对应的命令行窗口
echo.
echo 按任意键关闭此窗口...
pause >nul
