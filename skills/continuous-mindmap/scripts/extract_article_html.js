#!/usr/bin/env node
const fs = require('fs');

const [htmlPath, jsonOut, textOut] = process.argv.slice(2);
if (!htmlPath || !jsonOut || !textOut) {
  console.error('Usage: extract_article_html.js <html> <out.json> <out.txt>');
  process.exit(2);
}

const html = fs.readFileSync(htmlPath, 'utf8');

function extract(re) {
  const m = html.match(re);
  return m ? m[1] : '';
}

function decodeHtml(s = '') {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)));
}

function unescapeJs(s = '') {
  return s
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\\//g, '/')
    .replace(/\\n/g, '\n')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"');
}

const title =
  decodeHtml(extract(/<meta property="og:title" content="([^"]+)"/)) ||
  decodeHtml(extract(/<title[^>]*>([\s\S]*?)<\/title>/)) ||
  decodeHtml(unescapeJs(extract(/var msg_title = htmlDecode\("([\s\S]*?)"\);/)));

const description =
  decodeHtml(extract(/<meta property="og:description" content="([^"]*)"/)) ||
  decodeHtml(unescapeJs(extract(/var\s+msg_desc\s*=\s*'([\s\S]*?)';/)));

const publisher = decodeHtml(
  extract(/<meta name="author" content="([^"]+)"/) ||
  extract(/<meta property="article:author" content="([^"]+)"/) ||
  extract(/var nickname = htmlDecode\("([\s\S]*?)"\);/) ||
  extract(/var nickname\s*=\s*"([\s\S]*?)";/)
);

const createdAtSeconds = extract(/var ct\s*=\s*"(\d+)"/);
const publishedAt = createdAtSeconds
  ? new Date(Number(createdAtSeconds) * 1000).toLocaleString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      hour12: false,
    })
  : '';

let content =
  extract(/<article[^>]*>([\s\S]*?)<\/article>/) ||
  extract(/<main[^>]*>([\s\S]*?)<\/main>/);
if (!content) content = extract(/<div[^>]+id="js_content"[\s\S]*?>([\s\S]*?)<\/div>\s*<script nonce/);
if (!content) content = extract(/<div[^>]+id="js_content"[\s\S]*?>([\s\S]*?)<\/div>/);
if (!content) content = extract(/<body[^>]*>([\s\S]*?)<\/body>/);

content = decodeHtml(
  content
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<br\s*\/?\s*>/gi, '\n')
    .replace(/<\/(p|section|div|h\d|li|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
).trim();

const shortHeadings = content
  .split('\n')
  .map(s => s.trim())
  .filter(Boolean)
  .filter(s => s.length <= 90)
  .slice(0, 50);

const data = {
  title,
  description,
  publisher,
  published_at: publishedAt,
  content_length: content.length,
  headings: shortHeadings,
};

fs.writeFileSync(jsonOut, JSON.stringify(data, null, 2));
fs.writeFileSync(
  textOut,
  [
    `标题: ${title}`,
    `作者/账号: ${publisher}`,
    `摘要: ${description}`,
    `发布时间: ${publishedAt}`,
    '',
    content,
  ].join('\n')
);

console.log(JSON.stringify(data, null, 2));
