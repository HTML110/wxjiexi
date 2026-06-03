const express = require("express");
const axios = require("axios");
const app = express();
const PORT = process.env.PORT || 3666; // Render自动分配端口

//全局跨域
app.all("*", (req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "*");
  next();
});

//1、原解析接口
app.get("/api/douyin", async (req, res) => {
  try {
    let url = req.query.url;
    if (!url) return res.json({ code: 400, msg: "缺少链接" });
    // 1. 提取抖音短链接
    const realUrl = url.match(/https:\/\/v\.douyin\.com\/[a-zA-Z0-9]+/)?.[0];
    if (!realUrl) return res.json({ code: 400, msg: "链接格式错误" });

    const headers = {
      "User-Agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
    };
    console.log("解析链接：", realUrl);
    const { data: html } = await axios.get(realUrl, { headers });
    const vidMatch =
      html.match(/video\/(\d{15,})/) ||
      html.match(/"videoId":"(\d+)"/) ||
      html.match(/"awemeId":"(\d+)"/);
    if (!vidMatch) return res.json({ code: 500, msg: "解析失败" });
    const vid = vidMatch[1];
    const nwm_video_url = `https://aweme.snssdk.com/aweme/v1/play/?video_id=${vid}&ratio=1080p&line=0`;
    return res.json({
      code: 200,
      data: { nwm_video_url, title: "万能解析成功" },
    });
  } catch (err) {
    return res.json({ code: 500, msg: "服务异常", error: err.message });
  }
});

//2、【修复后的视频代理接口】关键：encodeURI、changeOrigin、stream正确写法
app.get("/api/proxy", async (req, res) => {
  try {
    let targetUrl = decodeURIComponent(req.query.url);
    const opt = {
      method: "GET",
      url: targetUrl,
      responseType: "stream",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 Mobile",
        Referer: "https://www.douyin.com/",
      },
    };
    const resp = await axios(opt);
    //返回视频流给小程序
    res.setHeader("Content-Type", "video/mp4");
    resp.data.pipe(res);
  } catch (e) {
    res.sendStatus(404);
  }
});

app.listen(PORT, () => {
  console.log(`服务启动:${PORT}`);
});
