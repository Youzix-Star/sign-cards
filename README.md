# ☁️ 云笺寻图 · 签到卡片站点（sign.youzix.top）

群友通过链接访问自己的**专属签到卡片网页**（入场动画 + 邮戳盖章 + 数字滚动）。

## 架构

```
AstrBot 插件（/签到）
   │ 生成 JSON（天数/连续天数/日期/图片URL/QQ号）
   ▼
GitHub 仓库 Youzix-Star/sign-cards（cards/<QQ号>.json）
   │ 每次签到推送覆盖
   ▼
Cloudflare Worker（连接 GitHub raw，带缓存）
   ▼
https://sign.youzix.top/?u=<QQ号>  ← 群内分享的链接
```

## 目录结构

```
├── public/index.html   ← 卡片网页（前端 + 动画）
├── worker.js           ← Cloudflare Worker（静态托管 + /api/card 代理）
├── wrangler.toml       ← Worker 配置
└── cards/              ← 插件推送的卡片 JSON（自动生成，勿手改）
```

## 部署

### 1. 上传本仓库代码到 GitHub（Youzix-Star/sign-cards）

**方式 A · 一键脚本**（推荐，无需 git 环境）：

```bash
cd web_sign
export GITHUB_TOKEN=ghp_你的token
python3 push_to_github.py          # 推送站点文件
python3 push_to_github.py --test   # （可选）推一个测试卡片
```

**方式 B · git**：直接把 `public/`、`worker.js`、`wrangler.toml`、`README.md` 推到仓库根目录。

### 2. 部署 Worker

```bash
npm i -g wrangler
wrangler login
wrangler deploy
```

### 3. 绑定域名

- Cloudflare 控制台 → Workers → 把 `sign.youzix.top` 绑到 `sign-cards` Worker
- 或在 Cloudflare DNS 添加 `sign` 的 CNAME 记录指向 Worker 域名

### 4. 插件端配置

在 `astrbot_plugin_setu_webui/main.py` 顶部：

```python
GITHUB_TOKEN = "ghp_你的token"   # 需仓库 contents 写权限
GITHUB_REPO = "Youzix-Star/sign-cards"
SIGN_WEB_URL = "https://sign.youzix.top"
```

重载插件后，群内 `/签到` 会自动：
1. 生成卡片图片发群
2. 把 JSON 推送到 `cards/<QQ号>.json`
3. 附带专属链接

## 注意

- `cards/` 会持续被推送覆盖，单文件仅几 KB，配额无忧。
- GitHub Token 请勿提交到公开仓库；插件 zip 亦请勿外传。
- 图片 URL 直接引用图源（uapis.cn 等），未存 GitHub。
