<div align="center">

<img src="../public/icon.svg" alt="My Expense" width="96" height="96" />

# My Expense

**这个月的钱花到哪里去了？** 一款快速、私密、可离线使用的记账应用，手机和浏览器都能用。

[**打开应用**](https://expense-bill.vercel.app) · [反馈问题](https://github.com/Ssuppanut/My-Expense/issues) · [隐私](https://expense-bill.vercel.app/privacy)

[English](../README.md) · [ไทย](README.th.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Bahasa Indonesia](README.id.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Português](README.pt.md) · **中文**

</div>

<p align="center">
  <img src="screenshots/dashboard-light.png" alt="月度概览" width="19%" />
  <img src="screenshots/quick-add.png" alt="带计算器的快速记账" width="19%" />
  <img src="screenshots/transactions.png" alt="按日分组的明细" width="19%" />
  <img src="screenshots/bills.png" alt="账单与订阅" width="19%" />
  <img src="screenshots/dashboard-dark.png" alt="深色主题" width="19%" />
</p>

## 这是什么

My Expense 是一款小应用，适合想知道钱花在哪里，却不想用表格、不想注册账号、也不想看广告的人。输入金额，点一下分类，就记好了。概览页让你一眼看清这个月。

所有数据都保存在**你的设备上**。无需注册，也没有保存你数据的服务器。备份是可选的，由你自己掌控。

## 功能

- **几秒钟记一笔。** 在专用数字键盘上输入金额，再点一下分类即可保存。键盘也是计算器（`+ - × ÷`），例如 `65 + 35 × 2`。可选的项目名称会推荐以前用过的名称及其分类。
- **月度概览。** 中间显示本月合计的环形图、与上月的对比、按金额排序的分类列表、支出节奏图、亮点和最近记录。用箭头切换月份。
- **明细列表。** 按日分组，支持搜索、按分类筛选、编辑、可撤销的删除，以及可撤销的“清空本月”。
- **账单与订阅。** 按月或按年，可设结束日期，可暂停和恢复，有到期列表和固定支出汇总。账单会在每个到期日自动记为一笔支出，“补记过往扣费”可以修复更早月份的缺漏。
- **自己的分类。** 可以修改默认分类，也可以添加带图标和颜色的新分类。
- **备份与迁移。** 导出和导入 JSON 备份（手机上会打开分享面板），导入和导出 CSV，30 天后还有温和的提醒。你还可以连接 **Google Drive**，把副本存到只有本应用能读取的隐藏文件夹里。
- **面向全世界。** 10 种语言和 20 种显示货币，默认跟随设备，浅色、深色或自动主题，手机上是底部面板，桌面上是菜单和大日历。
- **离线可用。** 它是 PWA：首次访问后，没有网络也能完整使用，还可以像普通应用一样安装。

## 如何使用

### 在浏览器中

打开 **<https://expense-bill.vercel.app>**。想先看看的话，在空白的概览页点“加载示例数据”。

### 安装到手机或电脑

- **iPhone 或 iPad（Safari）：** 点分享，再选**添加到主屏幕**
- **Android（Chrome）：** 菜单，再选**安装应用**（或**添加到主屏幕**）
- **桌面（Chrome 或 Edge）：** 地址栏里的安装图标

### 运行你自己的副本

可以直接 clone 后使用。需要 Node.js 20.19+ 或 22.12+ 和 npm。

```bash
git clone https://github.com/Ssuppanut/My-Expense.git
cd My-Expense
npm install
npm run dev
```

打开 <http://localhost:5173>。要发布自己的副本，运行 `npm run build`，把 `dist/` 文件夹上传到任意静态托管（Vercel、Netlify、Cloudflare Pages、GitHub Pages 等）。要让所有路径都回退到 `index.html`，就像 Vercel 上的 `vercel.json` 那样。

### 在自己的域名上使用 Google Drive

Google 登录与 Google Cloud 中登记的地址绑定，所以在其他域名上使用 Drive 按钮需要你自己的 client ID。其余功能不需要它。

1. 在 Google Cloud 中启用 **Google Drive API**，并创建类型为“Web 应用”的 **OAuth 客户端 ID**。
2. 在**已获授权的 JavaScript 来源**中添加你的网站地址（开发时再加 `http://localhost:5173`）。
3. 在同意屏幕上添加权限范围 `https://www.googleapis.com/auth/drive.appdata`。
4. 把 client ID 写进 `.env.local` 文件：`VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com`

## 你的数据与隐私

- 数据保存在这台设备浏览器的 IndexedDB 中。清除浏览器数据或换手机都会丢失，所以请做好备份。
- 应用没有统计分析、没有广告，也没有账号。除非你自己连接 Google Drive，否则不会向任何地方发送数据。
- 使用 Drive 时，应用只申请 `drive.appdata` 权限：隐藏文件夹里的一个备份文件。它看不到你 Drive 里的其他文件，你也可以随时断开连接。
- 数据按地址分别保存，所以另一个域名上的副本一开始是空的，直到你恢复备份。

完整政策见 [/privacy](https://expense-bill.vercel.app/privacy)。

## 给开发者

代码结构、数据模型、脚本、测试以及如何添加语言，见[英文 README](../README.md#for-developers) 和 [DECISIONS.md](../DECISIONS.md)。

## 翻译

应用和本页提供 10 种语言。所有翻译均由 AI 助手撰写，需要母语者审校。欢迎提交改进翻译的 pull request。
