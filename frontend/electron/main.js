const { app, BrowserWindow, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

// Log file path
const logPath = path.join(app.getPath('userData'), 'app.log');

function log(msg) {
  const timestamp = new Date().toISOString();
  const logMsg = `[${timestamp}] ${msg}\n`;
  console.log(msg);
  try {
    fs.appendFileSync(logPath, logMsg);
  } catch (e) {
    // Ignore log write errors
  }
}

async function startBackend() {
  try {
    // Get user data path for database
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'salary.db');

    log(`User data path: ${userDataPath}`);
    log(`Database path: ${dbPath}`);

    // Get backend path
    const appPath = app.getAppPath();
    const backendPath = path.join(appPath, 'resources', 'backend', 'server.js');

    log(`App path: ${appPath}`);
    log(`Backend path: ${backendPath}`);
    log(`Backend exists: ${fs.existsSync(backendPath)}`);

    // Check if backend exists
    if (!fs.existsSync(backendPath)) {
      throw new Error(`Backend not found: ${backendPath}`);
    }

    // Import backend module
    log('Importing backend module...');
    const backend = await import(backendPath);

    // Initialize database with custom path
    log('Initializing backend...');
    await backend.initApp(dbPath);

    // Start Express server on port 3001
    const PORT = 3001;

    // Kill any existing process on port
    try {
      const net = require('net');
      const server = net.createServer();
      await new Promise((resolve, reject) => {
        server.listen(PORT, () => {
          server.close(resolve);
        });
        server.on('error', async (err) => {
          if (err.code === 'EADDRINUSE') {
            log(`Port ${PORT} is in use, attempting to free...`);
            try {
              const { execSync } = require('child_process');
              const result = execSync(`netstat -ano | findstr :${PORT} | findstr LISTENING`, { encoding: 'utf8' });
              const match = result.match(/LISTENING\s+(\d+)/);
              if (match) {
                execSync(`taskkill /F /PID ${match[1]}`, { stdio: 'pipe' });
                await new Promise(r => setTimeout(r, 1000));
              }
            } catch (e) {
              // Ignore
            }
            resolve();
          } else {
            reject(err);
          }
        });
      });
    } catch (e) {
      log(`Port cleanup warning: ${e.message}`);
    }

    // Start server
    return new Promise((resolve, reject) => {
      const server = backend.app.listen(PORT, () => {
        log(`Backend server running on http://localhost:${PORT}`);
        resolve(server);
      });

      server.on('error', (err) => {
        log(`Server error: ${err.message}`);
        reject(err);
      });
    });

  } catch (err) {
    log(`Backend startup error: ${err.message}`);
    log(err.stack);
    throw err;
  }
}

function createWindow() {
  log('Creating window...');

  const appPath = app.getAppPath();

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    title: '工资管理系统',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // Load the app
  const indexPath = path.join(appPath, 'dist', 'index.html');

  log(`Loading index from: ${indexPath}`);
  log(`Index exists: ${fs.existsSync(indexPath)}`);

  if (fs.existsSync(indexPath)) {
    mainWindow.loadFile(indexPath);
  } else {
    // Fallback for development
    mainWindow.loadURL('http://localhost:5173');
  }

  // Show when ready
  mainWindow.once('ready-to-show', () => {
    log('Window ready to show');
    mainWindow.show();
  });

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  // Open external links in browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Main
app.whenReady().then(async () => {
  log('=== App Starting ===');
  log(`App version: ${app.getVersion()}`);
  log(`Electron: ${process.versions.electron}`);
  log(`Platform: ${process.platform} ${process.arch}`);
  log(`User data: ${app.getPath('userData')}`);

  try {
    // Start backend first
    await startBackend();

    // Then create window
    createWindow();
  } catch (err) {
    log(`Fatal error: ${err.message}`);
    dialog.showErrorBox('启动错误', `启动失败: ${err.message}\n\n请查看日志: ${logPath}`);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  log('All windows closed');
  app.quit();
});

app.on('before-quit', () => {
  log('App quitting...');
});

process.on('uncaughtException', (err) => {
  log(`Uncaught exception: ${err.message}\n${err.stack}`);
});
