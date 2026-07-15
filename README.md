# Copy JD — 招聘职位信息复制助手

一款基于 Manifest V3 的 Chrome / Edge 浏览器扩展，可从招聘岗位详情页提取岗位名称、公司名称和岗位描述，并一键复制为统一格式。

A Manifest V3 extension for Chrome and Edge that extracts the job title, company name, and job description from job-detail pages and copies them in a consistent format.

## 支持平台 / Supported Platforms

| 平台 / Platform | 域名 / Domain |
| --- | --- |
| BOSS 直聘 | `www.zhipin.com` |
| 前程无忧 / 51job | `jobs.51job.com` |
| 猎聘 / Liepin | `www.liepin.com` |
| 实习僧 / Shixiseng | `www.shixiseng.com` |
| 智联招聘 / Zhaopin | `www.zhaopin.com` |

## 功能 / Features

- 一键复制当前岗位的名称、公司名称和岗位描述。
- 使用语义标题、稳定属性、结构分析和候选区域评分定位正文。
- 支持 SPA/AJAX 动态更新，无需刷新即可识别新岗位。
- 清理隐藏水印、零宽字符、重复内容、招聘者信息和操作按钮。
- 使用 Shadow DOM 隔离悬浮按钮样式。
- 提供 Clipboard API、隐藏 textarea 和 offscreen document 三级复制回退。
- 所有职位数据均在浏览器本地处理，不上传到服务器。

---

- Copies the current job title, company name, and job description with one click.
- Locates content through semantic headings, stable attributes, structural analysis, and candidate scoring.
- Handles SPA/AJAX updates and recognizes a newly selected job without a page reload.
- Removes hidden watermark fragments, zero-width characters, duplicate text, recruiter cards, and action controls.
- Isolates the floating button with Shadow DOM.
- Uses a three-level clipboard fallback: Clipboard API, hidden textarea, and an offscreen document.
- Processes all job data locally in the browser and never uploads it to a server.

## 输出格式 / Output Format

```text
岗位名字：产品经理
公司名字：示例科技有限公司
岗位职责：
1. 负责产品规划和需求分析；
2. 协调设计、研发和测试团队推进项目；
3. 跟踪产品数据并持续优化。
```

## 安装 / Installation

### Chrome

1. 下载或克隆本仓库。
2. 打开 `chrome://extensions/`。
3. 开启右上角的“开发者模式”。
4. 点击“加载已解压的扩展程序”。
5. 选择包含 `manifest.json` 的项目目录。
6. 打开或刷新受支持的招聘网站。

### Edge

1. 下载或克隆本仓库。
2. 打开 `edge://extensions/`。
3. 开启“开发人员模式”。
4. 点击“加载解压缩的扩展”。
5. 选择包含 `manifest.json` 的项目目录。
6. 打开或刷新受支持的招聘网站。

### English

1. Download or clone this repository.
2. Open `chrome://extensions/` in Chrome or `edge://extensions/` in Edge.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the project directory containing `manifest.json`.
6. Open or refresh a supported recruitment website.

## 使用方法 / Usage

1. 正常打开一个受支持网站的岗位详情页。
2. 等待右侧悬浮按钮显示“复制职位描述”。
3. 点击按钮。
4. 扩展会将统一格式的岗位信息写入系统剪贴板。
5. 在目标简历或 JD 分析工具中粘贴内容。

---

1. Open a job-detail page on a supported website.
2. Wait until the floating button displays **复制职位描述**.
3. Click the button.
4. The extension writes the normalized job information to the system clipboard.
5. Paste it into your résumé or JD-analysis tool.

## 权限说明 / Permissions

| 权限 / Permission | 用途 / Purpose |
| --- | --- |
| `clipboardWrite` | 在用户点击按钮后写入剪贴板 / Writes to the clipboard after a user click |
| `offscreen` | 页面内复制失败时提供本地回退 / Provides a local fallback when in-page copying fails |
| 精确站点权限 / Exact host permissions | 仅在受支持的招聘网站运行 / Runs only on supported recruitment sites |

扩展不申请 `tabs`、`cookies`、`webRequest` 或全站访问权限。

The extension does not request `tabs`, `cookies`, `webRequest`, or unrestricted website access.

## 隐私与安全边界 / Privacy and Security

- 仅处理用户已经正常打开并显示在 DOM 中的岗位信息。
- 不绕过登录、验证码、访问频率限制或反机器人机制。
- 不读取隐藏接口，不拦截网站 API，不访问跨域 iframe。
- 不自动翻页、批量采集或自动点击沟通按钮。
- 不发送职位信息或个人数据到任何服务器。
- 不在控制台输出职位正文。

---

- Only processes job information already displayed in the current page DOM.
- Does not bypass authentication, CAPTCHAs, rate limits, or anti-bot controls.
- Does not access hidden endpoints, intercept internal APIs, or read cross-origin iframes.
- Does not paginate automatically, scrape jobs in bulk, or click communication buttons.
- Does not transmit job information or personal data to any server.
- Does not print job descriptions to the console.

## 项目结构 / Project Structure

```text
copy-jd/
├── manifest.json
├── content.js
├── content.css
├── background.js
├── offscreen.html
├── offscreen.js
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## 开发与调试 / Development and Debugging

- 修改代码后，在扩展管理页面点击“重新加载”。
- 在网页开发者工具的 **Sources → Content scripts** 中调试 `content.js`。
- 在扩展管理页面点击 Service Worker 链接查看 `background.js` 错误。
- 新增网站适配时，应优先使用语义文本、`data-*`、`aria-*`、链接结构等稳定信息，再使用站点专用选择器回退。
- 不要记录或上传真实岗位正文。

---

- After changing the code, click **Reload** on the extensions page.
- Debug `content.js` under **Sources → Content scripts** in DevTools.
- Open the Service Worker inspector from the extensions page to debug `background.js`.
- When adding a site adapter, prefer semantic text, `data-*`, `aria-*`, and URL structure before site-specific selector fallbacks.
- Never log or upload real job descriptions.

## 兼容性说明 / Compatibility

招聘网站可能随时调整页面结构。如果某个平台无法识别，请提交 Issue，并提供去除个人信息后的 DOM 结构或页面截图。请勿公开真实姓名、联系方式、账号信息或非公开职位数据。

Recruitment websites may change their page structure at any time. If extraction stops working, open an issue with a sanitized DOM sample or screenshot. Do not publish real names, contact details, account information, or private job data.

## 免责声明 / Disclaimer

本项目与 BOSS 直聘、前程无忧、猎聘、实习僧、智联招聘及其关联公司不存在隶属、合作或官方授权关系。各平台名称和商标归其各自权利人所有。使用者应遵守相关网站服务条款及当地法律法规。

This project is not affiliated with, endorsed by, or officially connected to BOSS Zhipin, 51job, Liepin, Shixiseng, Zhaopin, or their affiliates. All platform names and trademarks belong to their respective owners. Users are responsible for complying with applicable website terms and local laws.

## 贡献 / Contributing

欢迎提交 Issue 和 Pull Request。提交代码时请保持无第三方运行时依赖、最小权限和本地处理原则。

Issues and pull requests are welcome. Contributions should preserve the principles of no third-party runtime dependencies, minimum permissions, and local-only processing.

## 开源许可 / License

本项目采用 [MIT License](LICENSE) 开源。

This project is open source under the [MIT License](LICENSE).
