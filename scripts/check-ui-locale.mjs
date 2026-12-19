import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const sourceRoot = path.resolve("src");
const localeRoot = path.join(sourceRoot, "features/locale");
const readCatalog = (code) =>
  JSON.parse(fs.readFileSync(path.join(localeRoot, "messages", code + ".json"), "utf8"));
const az = readCatalog("az");
const known = new Set(Object.keys(az));
const errors = [];
const aliases = JSON.parse(fs.readFileSync(path.join(localeRoot, "legacyLabels.json"), "utf8"));
for (const key of Object.values(aliases))
  if (!known.has(key)) errors.push("Unknown legacy label key: " + key);
for (const language of ["az", "tr", "ru", "en"]) {
  const localized = readCatalog(language);
  for (const key of new Set([...Object.keys(az), ...Object.keys(localized)])) {
    if (!Object.hasOwn(az, key) || typeof localized[key] !== "string" || !localized[key].trim())
      errors.push(language + ": missing or extra translation " + key);
  }
}
const visibleAttributes = new Set([
  "placeholder",
  "aria-label",
  "title",
  "label",
  "description",
  "detail",
  "itemFromLabel",
  "hint",
  "actionLabel",
  "submitLabel",
  "emptyMessage",
  "alt",
  "zeroLabel",
  "suffix",
  "cancelLabel",
]);
const azLetters = /[əğışçöüƏĞİŞÇÖÜ]/;
function checkKey(key, file, node, source) {
  if ((azLetters.test(key) || /^(ui|booking|sync|logout|retry)\./.test(key)) && !known.has(key)) {
    const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    errors.push(`${file}:${line}: нужен постоянный ключ для ${JSON.stringify(key)}`);
  }
}

function checkFile(file) {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  function visit(node) {
    if (ts.isJsxText(node) && azLetters.test(node.text.trim())) {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      errors.push(`${file}:${line}: текст JSX не подключён к переводу`);
    }
    if (
      ts.isJsxAttribute(node) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer) &&
      visibleAttributes.has(node.name.getText(source)) &&
      azLetters.test(node.initializer.text)
    ) {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      errors.push(`${file}:${line}: атрибут ${node.name.getText(source)} не подключён к переводу`);
    }
    if (
      ts.isCallExpression(node) &&
      ["t", "ct", "translateUi"].includes(node.expression.getText(source)) &&
      node.arguments.length &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      checkKey(node.arguments[0].text, file, node, source);
    }
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(source) === "LocalizedText") {
      const value = node.attributes.properties.find(
        (attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText(source) === "value",
      );
      if (
        value?.initializer &&
        ts.isJsxExpression(value.initializer) &&
        value.initializer.expression &&
        ts.isStringLiteral(value.initializer.expression)
      ) {
        checkKey(value.initializer.expression.text, file, node, source);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (/\.tsx?$/.test(file)) checkFile(file);
  }
}

walk(sourceRoot);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Статические строки интерфейса подключены к переводам на русский, турецкий и английский.");
}
