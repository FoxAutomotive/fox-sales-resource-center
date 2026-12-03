// Shared reading/printing renderer. Resource content is data, never executable HTML.
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const inline = (text) =>
  escape(text).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
// The approved Markdown is stored verbatim in the manifest. Escape before formatting.
// This intentionally supports the headings, emphasis, numbered lists and paragraphs
// used by the supplied guides; raw HTML is never accepted.
export function quickGuideHTML(markdown) {
  const format = (text) => inline(text).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return markdown
    .trim()
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.split("\n");
      if (/^# /.test(lines[0]))
        return `<p class="quick-guide-original-title">${format(lines[0].slice(2))}</p>${lines
          .slice(1)
          .map((line) => `<p>${format(line)}</p>`)
          .join("")}`;
      if (/^## /.test(lines[0]))
        return `<section class="quick-guide-section"><h2>${format(lines[0].slice(3))}</h2>${renderLines(lines.slice(1))}</section>`;
      return renderLines(lines);
    })
    .join("");
  function renderLines(lines) {
    if (!lines.length) return "";
    if (lines.every((line) => /^\d+\. /.test(line)))
      return `<ol>${lines.map((line) => `<li>${format(line.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`;
    return `<p>${lines.map(format).join("<br>")}</p>`;
  }
}
export function fullTrainingHTML(resource) {
  if (!resource.moduleNumber) return "";
  return resource.fullTraining
    ? `<a class="text-link" href="${escape(resource.fullTraining)}" target="_blank" rel="noopener">View Full Training</a>`
    : `<span class="muted">Full training awaiting original Academy PDF</span>`;
}
// Original training files use native browser viewing, printing and saving.
export const isTrainingDocumentPath = (path) =>
  typeof path === "string" &&
  /^assets\/training\/ai\/[a-zA-Z0-9_-]+\.(pdf|png)$/.test(path);
export const isResourceFilePath = (path) =>
  typeof path === "string" &&
  /^assets\/(?:training\/ai|resources\/[a-z0-9-]+)\/[a-zA-Z0-9_-]+\.(pdf|png)$/.test(
    path,
  );
export const resourceDocumentPath = (resource) =>
  resource.file || resource.trainingDocument;
export function trainingDocumentHTML(resource) {
  const file = resourceDocumentPath(resource);
  const label =
    resource.type === "quick-guide"
      ? "View Quick Guide"
      : resource.category === "forms-documents"
        ? "View Document"
        : "View Training";
  return isResourceFilePath(file)
    ? `<a class="button secondary" href="${escape(file)}" target="_blank" rel="noopener">${label}</a>`
    : "";
}
export function publishedResources(data) {
  return data.resources.filter((resource) => resource.published === true);
}
export function resourceLocation(data, resource) {
  const category = data.categories.find((c) => c.id === resource.category);
  const group = data.groups?.find((g) => g.id === resource.group) || category;
  return { category, group };
}
const searchable = (value) =>
  String(value)
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
export function resourceGroups(data, { category = null, query = "" } = {}) {
  const words = searchable(query).trim().split(/\s+/).filter(Boolean);
  const grouped = new Map();
  for (const resource of publishedResources(data)) {
    if (!words.length && category && resource.category !== category) continue;
    const haystack = searchable(
      [resource.title, resource.description, ...(resource.keywords || [])].join(
        " ",
      ),
    );
    if (
      !words.every((word) =>
        word.length <= 2
          ? haystack.split(/[^\p{L}\p{N}]+/u).includes(word)
          : haystack.includes(word),
      )
    )
      continue;
    const location = resourceLocation(data, resource);
    if (!location.group) continue;
    const key = `${location.category.id}:${location.group.id}`;
    if (!grouped.has(key))
      grouped.set(key, {
        ...location.group,
        category: location.category.id,
        categoryName: location.category.name,
        resources: [],
      });
    grouped.get(key).resources.push(resource);
  }
  const order = [...(data.groups || []), ...data.categories].map((g) => g.id);
  return [...grouped.values()]
    .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    .map((group) => ({
      ...group,
      resources: group.resources.sort(
        (a, b) => (a.moduleNumber || Infinity) - (b.moduleNumber || Infinity),
      ),
    }));
}
export function resourceCardHTML(resource, categoryLabel = "") {
  const file = resourceDocumentPath(resource);
  return `<article>${categoryLabel ? `<p class="resource-category-label">${escape(categoryLabel)}</p>` : ""}<h3><a class="text-link" href="${file ? escape(file) : `#/resources/${escape(resource.id)}`}"${file ? ' target="_blank" rel="noopener"' : ""}>${escape(resource.title)}</a></h3><p>${escape(resource.description)}</p>${resource.moduleNumber ? `<div class="resource-catalog-actions"><a class="text-link" href="#/resources/${escape(resource.id)}">Read Quick Guide</a><a class="text-link" href="#/resources/${escape(resource.id)}?print">Print Quick Guide</a>${fullTrainingHTML(resource)}</div>` : file ? `<div class="resource-catalog-actions">${trainingDocumentHTML(resource)}</div>` : ""}</article>`;
}
export function resourceContentHTML(blocks, level = 2) {
  return blocks
    .map((block) => {
      if (block.type === "markdown") return quickGuideHTML(block.text);
      if (block.type === "section") {
        const heading = `h${Math.min(level, 6)}`;
        return `<${block.note ? "aside" : "section"} class="${block.note ? "resource-note" : "resource-section"}"><${heading}>${inline(block.title)}</${heading}>${resourceContentHTML(block.blocks, level + 1)}</${block.note ? "aside" : "section"}>`;
      }
      if (block.type === "paragraph") return `<p>${inline(block.text)}</p>`;
      if (block.type === "list")
        return `<ul>${block.items.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`;
      if (block.type === "exchange")
        return `<div class="resource-exchange">${block.turns.map((turn) => `<div class="resource-turn ${turn.speaker.toLowerCase()}"><p class="resource-speaker">${escape(turn.speaker)}</p>${turn.paragraphs.map((text) => `<p>“${inline(text)}”</p>`).join("")}</div>`).join("")}</div>`;
      if (block.type === "table")
        return `<table class="resource-table"><thead><tr>${block.headers.map((text) => `<th scope="col">${inline(text)}</th>`).join("")}</tr></thead><tbody>${block.rows.map((row) => `<tr>${row.map((text, index) => `<${index ? "td" : 'th scope="row"'}>${inline(text)}</${index ? "td" : "th"}>`).join("")}</tr>`).join("")}</tbody></table>`;
      throw new Error(`Unsupported resource block: ${block.type}`);
    })
    .join("");
}
export function validateResources(data) {
  const errors = [],
    check = (valid, message) => {
      if (!valid) errors.push(message);
    };
  if (
    !data ||
    data.schemaVersion !== 1 ||
    !Array.isArray(data.categories) ||
    !Array.isArray(data.resources)
  )
    return ["Resources: invalid manifest"];
  if (
    [...data.categories, ...data.resources].some(
      (item) => !item || typeof item !== "object",
    )
  )
    return ["Resources: invalid record"];
  const text = (value) => typeof value === "string" && value.trim().length > 0;
  const identifiers = (items, label) => {
    check(
      items.every(
        (item) =>
          item &&
          typeof item.id === "string" &&
          /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id),
      ),
      `Resources: invalid ${label} ID`,
    );
    check(
      new Set(items.map((item) => item?.id)).size === items.length,
      `Resources: duplicate ${label} ID`,
    );
  };
  identifiers(data.categories, "category");
  identifiers(data.resources, "resource");
  for (const category of data.categories)
    check(text(category.name), "Resources: category name required");
  if (data.groups !== undefined) {
    if (
      !Array.isArray(data.groups) ||
      data.groups.some((g) => !g || typeof g !== "object")
    )
      return ["Resources: invalid groups"];
    identifiers(data.groups, "group");
    for (const group of data.groups) {
      check(text(group.name), "Resources: group name required");
      check(
        data.categories.some((c) => c.id === group.category),
        "Resources: unknown group category",
      );
    }
  }
  function blocks(items, depth = 0) {
    if (!Array.isArray(items) || !items.length || depth > 5) {
      errors.push("Resources: invalid/empty content or excessive nesting");
      return;
    }
    for (const block of items) {
      if (!block || typeof block !== "object") {
        errors.push("Resources: invalid content block");
        continue;
      }
      switch (block.type) {
        case "markdown":
          check(
            text(block.text) && /^# Module \d+: /m.test(block.text),
            "Resources: invalid quick-guide Markdown",
          );
          break;
        case "section":
          check(text(block.title), "Resources: section title required");
          check(
            block.note === undefined || typeof block.note === "boolean",
            "Resources: invalid note flag",
          );
          blocks(block.blocks, depth + 1);
          break;
        case "paragraph":
          check(text(block.text), "Resources: paragraph required");
          break;
        case "list":
          check(
            Array.isArray(block.items) &&
              block.items.length &&
              block.items.every(text),
            "Resources: invalid list",
          );
          break;
        case "exchange":
          check(
            Array.isArray(block.turns) &&
              block.turns.length &&
              block.turns.every(
                (turn) =>
                  turn &&
                  ["Salesperson", "Customer"].includes(turn.speaker) &&
                  Array.isArray(turn.paragraphs) &&
                  turn.paragraphs.length &&
                  turn.paragraphs.every(text),
              ),
            "Resources: invalid dialogue",
          );
          break;
        case "table":
          check(
            Array.isArray(block.headers) &&
              block.headers.length &&
              block.headers.every(text) &&
              Array.isArray(block.rows) &&
              block.rows.length &&
              block.rows.every(
                (row) =>
                  Array.isArray(row) &&
                  row.length === block.headers.length &&
                  row.every(text),
              ),
            "Resources: invalid table",
          );
          break;
        default:
          errors.push("Resources: unsupported content block");
      }
    }
  }
  for (const resource of data.resources) {
    check(
      [resource.title, resource.heading, resource.description].every(text),
      `Resources: ${resource.id} missing metadata`,
    );
    check(
      resource.subtitle === undefined || text(resource.subtitle),
      "Resources: invalid subtitle",
    );
    check(
      typeof resource.published === "boolean",
      "Resources: published must be boolean",
    );
    check(
      data.categories.some((category) => category.id === resource.category),
      "Resources: unknown category",
    );
    if (resource.group !== undefined)
      check(
        data.groups?.some(
          (g) => g.id === resource.group && g.category === resource.category,
        ),
        "Resources: invalid resource group/category",
      );
    if (resource.keywords !== undefined)
      check(
        Array.isArray(resource.keywords) && resource.keywords.every(text),
        "Resources: invalid keywords",
      );
    if (resource.type !== undefined)
      check(
        [
          "page",
          "training-module",
          "training-document",
          "quick-guide",
          "document",
        ].includes(resource.type),
        "Resources: invalid resource type",
      );
    if (resource.file !== undefined) {
      check(
        isResourceFilePath(resource.file),
        "Resources: invalid document path",
      );
      check(
        resource.trainingDocument === undefined &&
          resource.content === undefined &&
          resource.moduleNumber === undefined,
        "Resources: ambiguous document destination",
      );
    }
    if (resource.revisedOn !== undefined)
      check(
        /^\d{4}-\d{2}-\d{2}$/.test(resource.revisedOn) &&
          !Number.isNaN(Date.parse(resource.revisedOn)) &&
          new Date(resource.revisedOn).toISOString().slice(0, 10) ===
            resource.revisedOn,
        "Resources: invalid revision date",
      );
    if (resource.moduleNumber !== undefined) {
      check(
        Number.isInteger(resource.moduleNumber) &&
          resource.moduleNumber >= 1 &&
          resource.moduleNumber <= 10,
        "Resources: invalid module number",
      );
      check(
        resource.fullTraining === null ||
          (typeof resource.fullTraining === "string" &&
            /^assets\/training\/(?:full\/)?[a-zA-Z0-9_-]+\.pdf$/.test(
              resource.fullTraining,
            )),
        "Resources: invalid training PDF path",
      );
    }
    if (resource.trainingDocument !== undefined) {
      check(
        isTrainingDocumentPath(resource.trainingDocument) ||
          (!resource.published && resource.trainingDocument === null),
        "Resources: invalid training document path",
      );
      check(
        resource.moduleNumber === undefined,
        "Resources: document training cannot replace a Playbook module",
      );
      check(
        resource.content === undefined,
        "Resources: document training must use the original file, not rewritten content",
      );
    } else if (resource.file === undefined) blocks(resource.content);
  }
  return errors;
}
