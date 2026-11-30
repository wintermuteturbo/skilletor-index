// Lists search.json and filters it as `skilletor search` does (D114): an entry matches when its
// name or description holds any of the words, ignoring case; entries holding more of them come
// first, then in the file's order. Every value is set as text, never as HTML, since descriptions
// come from the listed repositories.
//
// A keystroke costs the matching alone, whatever the index's size: each entry is lowercased once,
// at load; only the first PAGE matches are drawn, and "Show more" draws the next PAGE; and the
// keys typed before the next frame are searched once.
"use strict";

const PAGE = 50;
const query = document.getElementById("q");
const status = document.getElementById("status");
const results = document.getElementById("results");
const more = document.getElementById("more");
let entries = [];
// Each entry's name and description, lowercased, joined by a newline, which no word holds.
let haystacks = [];
// The entries the words keep, and how many of them are drawn.
let shown = [];
let drawn = 0;
let scheduled = false;

function matching(words) {
  if (words.length === 0) return entries;
  const found = [];
  for (let order = 0; order < entries.length; order++) {
    const haystack = haystacks[order];
    let held = 0;
    for (const word of words) if (haystack.includes(word)) held++;
    if (held > 0) found.push({ entry: entries[order], held, order });
  }
  found.sort((a, b) => b.held - a.held || a.order - b.order);
  return found.map((item) => item.entry);
}

// A repository's web page, for a github.com or other https remote; none for anything else.
function repositoryLink(remote) {
  if (typeof remote !== "string" || !remote.startsWith("https://")) return null;
  return remote.replace(/\.git$/, "");
}

function text(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value;
  return element;
}

function copyButton(command) {
  const button = text("button", "copy", "Copy");
  button.type = "button";
  button.setAttribute("aria-label", `Copy ${command}`);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(command);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Select it";
    }
    setTimeout(() => { button.textContent = "Copy"; }, 1500);
  });
  return button;
}

function item(entry) {
  const li = document.createElement("li");
  const head = document.createElement("div");
  head.className = "head";
  head.append(text("span", "name", entry.name), text("span", "version", entry.version));
  if (entry.kind === "collection") head.append(text("span", "kind", "collection"));
  li.append(head, text("p", "description", entry.description));

  const link = repositoryLink(entry.repository);
  if (link) {
    const a = text("a", "repository", link.replace(/^https:\/\//, ""));
    a.href = link;
    a.rel = "noopener";
    li.append(a);
  }

  const command = `skilletor add ${entry.name}`;
  const row = document.createElement("div");
  row.className = "command";
  row.append(text("code", null, command), copyButton(command));
  li.append(row);
  return li;
}

// Draws the next PAGE of the entries the words keep, and offers the rest.
function drawMore() {
  const next = shown.slice(drawn, drawn + PAGE);
  results.append(...next.map(item));
  drawn += next.length;
  const left = shown.length - drawn;
  more.hidden = left === 0;
  more.textContent = `Show ${Math.min(PAGE, left)} more of ${left}`;
}

function show() {
  const words = query.value.toLowerCase().split(/\s+/).filter(Boolean);
  shown = matching(words);
  drawn = 0;
  results.replaceChildren();
  drawMore();
  const total = entries.length;
  if (total === 0) {
    status.textContent = "The index lists nothing yet.";
  } else if (words.length === 0) {
    status.textContent = `${total} ${total === 1 ? "package" : "packages"} listed.`;
  } else {
    status.textContent = shown.length === 0
      ? "Nothing matches. Try fewer or shorter words."
      : `${shown.length} of ${total} match.`;
  }
}

async function load() {
  try {
    const response = await fetch("search.json", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const file = await response.json();
    if (!Array.isArray(file)) throw new Error("search.json isn't a list");
    entries = file.filter((entry) => entry && typeof entry.name === "string"
      && typeof entry.description === "string" && typeof entry.version === "string");
    haystacks = entries.map((entry) => `${entry.name}\n${entry.description}`.toLowerCase());
    show();
  } catch (error) {
    status.textContent = `The index's search file couldn't be read (${error.message}).`;
  }
}

query.addEventListener("input", () => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    show();
  });
});
more.addEventListener("click", drawMore);
// The website's search box opens this page as `?q=<words>`, so it starts filtered by them.
const asked = new URLSearchParams(location.search).get("q");
if (asked) query.value = asked;
load();
