// Cloudflare Worker —— 云笺寻图 · 签到卡片站点
// 职责：
//   1. 托管 public/ 静态资源（前端页面）
//   2. 代理 GitHub 仓库中的卡片 JSON（cards/<uid>.json），带缓存与 CORS
//
// 部署：wrangler deploy（详见 README.md）
// 绑定域名：sign.youzix.top

const REPO = "Youzix-Star/sign-cards";
const BRANCH = "main";
const GITHUB_RAW = `https://raw.githubusercontent.com/${REPO}/${BRANCH}`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=60",
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // 静态资源（public/ 目录由 Workers Assets 托管）
    if (path === "/" || path === "/index.html" || path === "/favicon.ico") {
      return env.ASSETS.fetch(request);
    }

    // 卡片 JSON 代理：GET /api/card?u=<uid>
    if (path === "/api/card") {
      if (request.method !== "GET") return json({ error: "method not allowed" }, 405);
      const uid = (url.searchParams.get("u") || "").trim();
      if (!/^\d+$/.test(uid) || uid.length > 32) return json({ error: "bad uid" }, 400);

      const cache = caches.default;
      const cacheKey = new Request(`${GITHUB_RAW}/cards/${uid}.json`);
      let res = await cache.match(cacheKey);
      if (!res) {
        try {
          const upstream = await fetch(cacheKey, { cf: { cacheTtl: 60 } });
          if (!upstream.ok) return json({ error: "no card yet" }, 404);
          res = json(await upstream.json());
          await cache.put(cacheKey, res.clone());
        } catch (e) {
          return json({ error: "upstream error" }, 502);
        }
      }
      return res;
    }

    // 其余路径回退到首页
    return env.ASSETS.fetch(new Request("https://sign.youzix.top/", request));
  },
};
