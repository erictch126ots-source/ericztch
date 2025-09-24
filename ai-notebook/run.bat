@echo off
chcp 65001 >nul
echo.
echo ========================================
echo    🤖 AI智能记事本 启动脚本
echo ========================================
echo.

:: 检查Python是否安装
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误：未检测到Python环境
    echo 请先安装Python 3.8+，参考 环境安装指南.md
    echo.
    pause
    exit /b 1
)

:: 检查Node.js是否安装
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 错误：未检测到Node.js环境
    echo 请先安装Node.js 16+，参考 环境安装指南.md
    echo.
    pause
    exit /b 1
)

echo ✅ 环境检查通过
echo.

:: 启动后端服务
echo 🚀 启动后端服务...
cd /d "%~dp0backend"

:: 检查虚拟环境是否存在
if not exist "venv" (
    echo 📦 创建Python虚拟环境...
    python -m venv venv
    if %errorlevel% neq 0 (
        echo ❌ 创建虚拟环境失败
        pause
        exit /b 1
    )
)

:: 激活虚拟环境
echo 🔧 激活虚拟环境...
call venv\Scripts\activate.bat
if %errorlevel% neq 0 (
    echo ❌ 激活虚拟环境失败
    echo 请检查PowerShell执行策略设置
    pause
    exit /b 1
)

:: 安装Python依赖
echo 📚 安装Python依赖包...
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ❌ 安装依赖包失败
    echo 尝试使用国内镜像源...
    pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple/
    if %errorlevel% neq 0 (
        echo ❌ 依赖安装失败，请检查网络连接
        pause
        exit /b 1
    )
)

:: 启动后端服务（后台运行）
echo 🌐 启动Flask后端服务...
start "AI记事本-后端" cmd /k "python app.py"

:: 等待后端启动
echo ⏳ 等待后端服务启动...
timeout /t 3 /nobreak >nul

:: 启动前端服务
echo 🎨 启动前端服务...
cd /d "%~dp0frontend"

:: 检查前端依赖是否已安装
if not exist "node_modules" (
    echo 📦 安装前端依赖包...
    npm install
    if %errorlevel% neq 0 (
        echo ❌ 前端依赖安装失败
        echo 尝试使用淘宝镜像源...
        npm install --registry=https://registry.npmmirror.com
        if %errorlevel% neq 0 (
            echo ❌ 前端依赖安装失败，请检查网络连接
            pause
            exit /b 1
        )
    )
)

:: 启动前端开发服务器
echo 🚀 启动Vue前端服务...
start "AI记事本-前端" cmd /k "npm run dev"

echo.
echo ========================================
echo    🎉 启动完成！
echo ========================================
echo.
echo 📍 后端服务: http://localhost:5000
echo 📍 前端应用: http://localhost:5173
echo.
echo 💡 使用说明：
echo    1. 等待前端页面自动打开
echo    2. 在设置中配置您的Deepseek API Key
echo    3. 开始使用AI智能记事本！
echo.
echo 🛑 停止服务：关闭对应的命令行窗口
echo.
echo 按任意键退出启动脚本...
pause >nul