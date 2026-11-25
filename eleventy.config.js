// 保險工具人 · Eleventy 設定
// 輸出與輸入結構一致，保留既有網址（index.html 巢狀目錄）
const fs = require("fs");

function formatIsoDate(value) {
  if (!value) return "";
  if (value instanceof Date && !isNaN(value.getTime())) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, "0");
    const d = String(value.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const matched = String(value).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return matched ? matched[1] : "";
}

function frontMatterDate(inputPath) {
  if (!inputPath || !fs.existsSync(inputPath)) return "";
  const text = fs.readFileSync(inputPath, "utf8");
  if (!text.startsWith("---")) return "";
  const end = text.indexOf("\n---", 3);
  if (end < 0) return "";
  const fm = text.slice(3, end);
  const matched = fm.match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})/m);
  return matched ? matched[1] : "";
}

module.exports = function (eleventyConfig) {
  // 直接複製到輸出的靜態資產
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/accident/car-accident/assets");
  eleventyConfig.addPassthroughCopy("src/tools/mobile-scan/assets");

  // 計算相對路徑前綴：根目錄 ""、一層 "../"、兩層 "../../"
  // page.url 可能為 "/"、"/about/" 或 "/about/index.html" 等型式，先正規化再算深度
  eleventyConfig.addFilter("relbase", function (url) {
    let u = String(url || "/");
    u = u.replace(/(^|\/)index\.html?$/i, "/");
    const parts = u.split("/").filter(Boolean);
    return parts.length === 0 ? "" : "../".repeat(parts.length);
  });

  // 把頁面路徑組成正式站的絕對網址（site.url 已含 /insurance-toolman，page.url 不含）
  eleventyConfig.addFilter("absoluteUrl", function (url, base) {
    const root = String(base || "").replace(/\/+$/, "");
    let path = String(url || "/");
    path = path.replace(/(^|\/)index\.html?$/i, "/");
    if (!path.startsWith("/")) path = "/" + path;
    if (path === "") path = "/";
    return root + path;
  });

  eleventyConfig.addFilter("xmlEscape", function (value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  });

  // lastmod：優先 reviewed；否則只用 front matter 的 date，不用檔案系統日期
  eleventyConfig.addFilter("sitemapLastmod", function (item) {
    const reviewed = item && item.data && item.data.reviewed;
    if (reviewed) return formatIsoDate(reviewed);
    const inputPath = item && item.inputPath;
    return frontMatterDate(inputPath);
  });

  eleventyConfig.addCollection("sitemapPages", function (api) {
    return api.getAll().filter((item) => {
      const out = String(item.outputPath || "");
      if (!out.endsWith(".html") && !out.endsWith(".htm")) return false;
      const url = String(item.url || "");
      const normalized = url.replace(/\/+$/, "") || "/";
      if (normalized === "/404" || normalized.endsWith("/404") || url === "/404.html") return false;
      const draft = item.data && item.data.draft;
      if (draft === true || draft === "true") return false;
      return true;
    }).sort((a, b) => String(a.url || "").localeCompare(String(b.url || "")));
  });

  // 分類頁自動收集：葉子頁面在 front matter 加 tags: toolItem／learnItem，並以 order 排序
  eleventyConfig.addCollection("toolsList", function (api) {
    return api.getFilteredByTag("toolItem").sort((a, b) => (a.data.order || 99) - (b.data.order || 99));
  });
  eleventyConfig.addCollection("learnList", function (api) {
    return api.getFilteredByTag("learnItem").sort((a, b) => (a.data.order || 99) - (b.data.order || 99));
  });
  eleventyConfig.addCollection("accidentList", function (api) {
    return api.getFilteredByTag("accidentItem").sort((a, b) => (a.data.order || 99) - (b.data.order || 99));
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      layouts: "_includes/layouts",
      data: "_data",
    },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: false,
  };
};