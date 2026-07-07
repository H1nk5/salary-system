# 💰 工资管理系统

<p align="center">
  <img src="https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react" alt="React">
  <img src="https://img.shields.io/badge/Electron-28-blue?style=for-the-badge&logo=electron" alt="Electron">
  <img src="https://img.shields.io/badge/Node.js-18-green?style=for-the-badge&logo=node.js" alt="Node.js">
  <img src="https://img.shields.io/badge/SQLite-3-blue?style=for-the-badge&logo=sqlite" alt="SQLite">
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License">
</p>

<p align="center">
  专为零售/门店场景设计的本地化工资表管理系统<br>
  支持复杂 Excel 排版导出，一键生成标准工资表
</p>

---

## ✨ 功能特性

### 📋 人员管理
- 员工信息增删改查
- 支持 Excel 批量导入
- 默认薪资配置自动记忆
- 门店/岗位字典管理

### 📝 月度工资录入
- 一键从人员主档或上月数据初始化
- 搜索下拉框快速添加员工
- 电子表格般的行内编辑体验
- 实时工资计算，无需手动保存

### 📊 报表导出
- 完美还原"岗位在姓名上方"的特殊排版
- 按门店分块展示
- 支持合并单元格、边框、背景色
- 一键导出标准 Excel 文件

### ⚙️ 系统设置
- 可配置每月应出勤天数
- 门店/岗位字典管理
- 公司名称自定义

---

## 🖥️ 界面预览

```
┌─────────────────────────────────────────────────────────────┐
│  💰 工资管理系统                                              │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                       │
│  │工资录入│ │人员管理│ │导出报表│ │系统设置│                       │
│  └──────┘ └──────┘ └──────┘ └──────┘                       │
├─────────────────────────────────────────────────────────────┤
│  2026年 ▼  7月 ▼  [从主档初始化] [导入上月数据]                 │
│                                                             │
│  ┌─────┬────┬────┬────┬────┬────┬────┬────┬────┬────┐     │
│  │岗位 │姓名│出勤│请假│基础│社保│综合│... │提成│实发│     │
│  ├─────┼────┼────┼────┼────┼────┼────┼────┼────┼────┤     │
│  │课长 │张三│ 26 │  0 │2000│1000│1500│ ...│ 500│5600│     │
│  │营业员│李四│ 28 │  2 │1800│ 900│1200│ ...│ 300│4500│     │
│  └─────┴────┴────┴────┴────┴────┴────┴────┴────┴────┘     │
└─────────────────────────────────────────────────────────────┘
```

---

## 🛠️ 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端** | React 18 + Tailwind CSS | 响应式 UI，现代简约风格 |
| **后端** | Node.js + Express | RESTful API 服务 |
| **数据库** | SQLite (sql.js) | 本地轻量级数据库 |
| **桌面** | Electron | 跨平台桌面应用 |
| **Excel** | exceljs | Excel 导出 |

---

## 📦 安装与运行

### 方式一：直接运行 EXE（推荐）

1. 从 [Releases](https://github.com/your-username/salary-system/releases) 下载最新版
2. 解压到任意目录
3. 双击 `工资管理系统.exe` 运行

### 方式二：从源码运行

```bash
# 1. 克隆仓库
git clone https://github.com/your-username/salary-system.git
cd salary-system

# 2. 安装后端依赖
cd backend
npm install

# 3. 安装前端依赖
cd ../frontend
npm install

# 4. 启动后端（新终端）
cd backend
npm start

# 5. 启动前端（新终端）
cd frontend
npm run dev

# 6. 打开浏览器访问
# http://localhost:5173
```

### 方式三：打包成 EXE

```bash
cd frontend
npm run build
npx electron-packager . 工资管理系统 --platform=win32 --arch=x64 --out=release
```

---

## 📊 工资计算公式

```
标准基本工资 = 基础工资 + 社保补贴 + 综合补贴

请假扣款 = 标准基本工资 ÷ 应出勤天数 × 请假天数

实发工资 = 标准基本工资
         + 岗位补助
         + 全勤奖
         + 绩效考核
         + 任务奖
         + 公休补助
         + 提成
         + 无投诉奖
         + 无错误奖
         + 岗位补贴
         - 请假扣款
         - 漏卡/迟到扣款
```

### 各岗位特殊项目

| 岗位类型 | 特殊项目 |
|----------|----------|
| 课长/管理层 | 岗位补助(1000)、公休补助、任务奖(可为负) |
| 刀手/技术岗 | 岗位补助(800)、公休补助 |
| 收银/客服 | 无投诉奖、无错误奖、岗位补贴 |
| 装卸工/课助 | 公休补助(60-90) |
| 促销员 | 仅基础工资，无其他补贴 |

---

## 📁 项目结构

```
salary-system/
├── backend/                    # 后端服务
│   ├── server.js              # Express API 服务
│   ├── db.js                  # SQLite 数据库操作
│   ├── excel-export.js        # Excel 导出核心逻辑
│   └── package.json
├── frontend/                   # 前端应用
│   ├── src/
│   │   ├── components/        # React 组件
│   │   │   ├── EmployeeList   # 人员管理
│   │   │   ├── MonthlyEntry   # 月度录入
│   │   │   ├── ExportHistory  # 报表导出
│   │   │   └── Settings       # 系统设置
│   │   ├── utils/             # 工具函数
│   │   │   ├── api.js         # API 封装
│   │   │   └── salary.js      # 工资计算
│   │   ├── App.jsx            # 主应用
│   │   └── main.jsx           # 入口文件
│   ├── electron/              # Electron 主进程
│   │   └── main.js            # 桌面应用入口
│   ├── index.html
│   └── package.json
├── .gitignore
├── LICENSE
└── README.md
```

---

## 📝 Excel 导入格式

支持两种格式：

### 格式一：标准员工列表

| 姓名 | 门店 | 岗位 | 基础工资 | 社保补贴 | 综合补贴 | 岗位补助 |
|------|------|------|----------|----------|----------|----------|
| 张三 | 一店 | 课长 | 2000 | 1000 | 1500 | 1000 |
| 李四 | 一店 | 营业员 | 1800 | 900 | 1200 | 0 |

### 格式二：工资表格式（自动识别）

```
华联城2026年5月份工资
水产课
课长 | 出勤 | 基础 | 社保补贴 | 综合补贴 | ...
范志军 | 28 | 1935 | 968 | 1936 | ...
张贝霞 | 31 | 2000 | 1000 | 1500 | ...
```

---

## 🔧 API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/shops | 获取门店列表 |
| POST | /api/shops | 新增门店 |
| GET | /api/positions | 获取岗位列表 |
| GET | /api/employees | 获取员工列表 |
| POST | /api/employees | 新增员工 |
| PUT | /api/employees/:id | 更新员工 |
| DELETE | /api/employees/:id | 删除员工 |
| GET | /api/salary/:year/:month | 获取月度工资 |
| POST | /api/salary/:year/:month | 保存月度工资 |
| POST | /api/salary/:year/:month/init | 初始化月份数据 |
| GET | /api/export/:year/:month | 导出 Excel |
| GET | /api/settings | 获取系统设置 |
| PUT | /api/settings | 更新系统设置 |

---

## 💾 数据备份

数据库文件位置：
- **开发环境**：`backend/salary.db`
- **打包应用**：`%APPDATA%\工资管理系统\salary.db`

定期备份此文件即可保存所有数据。

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建你的分支 (`git checkout -b feature/AmazingFeature`)
3. 提交你的更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开一个 Pull Request

---

## 📄 许可证

本项目基于 MIT 许可证开源 - 详见 [LICENSE](LICENSE) 文件

---

## 🙏 致谢

- [React](https://reactjs.org/)
- [Electron](https://www.electronjs.org/)
- [Express](https://expressjs.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [exceljs](https://github.com/exceljs/exceljs)

---

<p align="center">
  Made with ❤️ for retail workers
</p>
