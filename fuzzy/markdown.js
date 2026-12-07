// markdown.js
// Small, safe Markdown renderer for note content.
//
// All text is HTML-escaped before any markup is added, so note content can
// never inject tags or attributes. Links are limited to http(s) and mailto.
//
// Supported: # headings, paragraphs (single newlines become <br>), **bold**,
// *italic* / _italic_, ~~strike~~, `inline code`, ``` fenced code blocks,
// [links](https://...), bare http(s) URLs, - / * / + and 1. lists,
// - [ ] / - [x] task items, > blockquotes, and --- rules.

import { escHtml } from "./utils.js";

const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

function isSafeLink(url) {
  try {
    return LINK_PROTOCOLS.has(new URL(url).protocol);
  } catch {
    return false;
  }
}

function linkHtml(url, innerHtml) {
  return `<a href="${escHtml(url)}" target="_blank" rel="noopener noreferrer">${innerHtml}</a>`;
}

// ------------------------------------------------------------
// Inline
// ------------------------------------------------------------

function renderInline(text) {
  // Pieces that must not be touched by later steps are swapped for
  // \u0000<n>\u0000 placeholders and restored at the end. \u0000 is stripped
  // from the source in renderMarkdown, so it can't collide with user text.
  const saved = [];
  const stash = (html) => `\u0000${saved.push(html) - 1}\u0000`;

  // `code`
  text = text.replace(/`([^`\n]+)`/g, (_, code) =>
    stash(`<code>${escHtml(code)}</code>`),
  );

  // [label](url)
  text = text.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (match, label, url) =>
    isSafeLink(url) ? stash(linkHtml(url, renderEmphasis(escHtml(label)))) : match,
  );

  // Bare URLs. Trailing punctuation is left out of the link.
  text = text.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,:;!?"')\]]/g, (url) =>
    isSafeLink(url) ? stash(linkHtml(url, escHtml(url))) : url,
  );

  let html = renderEmphasis(escHtml(text));
  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => saved[Number(i)]);
}

// Runs on already-escaped HTML.
function renderEmphasis(html) {
  return html
    .replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^\w])__(?=\S)(.+?)(?<=\S)__(?!\w)/g, "$1<strong>$2</strong>")
    .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, "<del>$1</del>")
    .replace(/\*(?=\S)(.+?)(?<=\S)\*/g, "<em>$1</em>")
    .replace(/(^|[^\w])_(?=\S)(.+?)(?<=\S)_(?!\w)/g, "$1<em>$2</em>");
}

// ------------------------------------------------------------
// Blocks
// ------------------------------------------------------------

const FENCE = /^\s*```/;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const QUOTE = /^\s*>\s?(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const ORDERED = /^\s*(\d+)[.)]\s+(.*)$/;
const TASK = /^\[([ xX])\]\s+(.*)$/;

function renderListItem(content) {
  const task = content.match(TASK);
  if (task) {
    const checked = task[1] !== " " ? " checked" : "";
    return `<li class="md-task"><input type="checkbox" disabled${checked}/> ${renderInline(task[2])}</li>`;
  }
  return `<li>${renderInline(content)}</li>`;
}

function renderBlocks(lines) {
  const out = [];
  let paragraph = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${paragraph.map(renderInline).join("<br>")}</p>`);
      paragraph = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (FENCE.test(line)) {
      flushParagraph();
      const code = [];
      i++;
      while (i < lines.length && !FENCE.test(lines[i])) code.push(lines[i++]);
      out.push(`<pre><code>${escHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    if (line.trim() === "") {
      flushParagraph();
      continue;
    }

    let m;
    if ((m = line.match(HEADING))) {
      flushParagraph();
      const level = m[1].length;
      out.push(`<h${level}>${renderInline(m[2])}</h${level}>`);
      continue;
    }

    if (RULE.test(line)) {
      flushParagraph();
      out.push("<hr>");
      continue;
    }

    if (QUOTE.test(line)) {
      flushParagraph();
      const quoted = [];
      while (i < lines.length && (m = lines[i].match(QUOTE))) {
        quoted.push(m[1]);
        i++;
      }
      i--;
      out.push(`<blockquote>${renderBlocks(quoted)}</blockquote>`);
      continue;
    }

    if (BULLET.test(line) || ORDERED.test(line)) {
      flushParagraph();
      const ordered = !BULLET.test(line);
      const pattern = ordered ? ORDERED : BULLET;
      const start = ordered ? Number(line.match(ORDERED)[1]) : 1;
      const items = [];
      while (i < lines.length && (m = lines[i].match(pattern))) {
        items.push(renderListItem(ordered ? m[2] : m[1]));
        i++;
      }
      i--;
      const tag = ordered ? "ol" : "ul";
      const startAttr = ordered && start !== 1 ? ` start="${start}"` : "";
      out.push(`<${tag}${startAttr}>${items.join("")}</${tag}>`);
      continue;
    }

    paragraph.push(line);
  }

  flushParagraph();
  return out.join("");
}

export function renderMarkdown(source) {
  const lines = String(source ?? "")
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  return renderBlocks(lines);
}
