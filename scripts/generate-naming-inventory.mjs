import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { extname, relative, resolve, sep } from "node:path";
import ts from "typescript";

const root = process.cwd();
const rows = new Map();
const ignoredDirectories = new Set([
  ".git",
  ".next",
  ".aws",
  ".codex",
  ".agents",
  ".codex-build",
  ".secrets",
  ".worktrees",
  "node_modules",
  "output",
  "private",
  "dist",
  "coverage",
]);
const supportedCode = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);

function posix(path) {
  return relative(root, path).split(sep).join("/");
}

function add(kind, identifier, file, location) {
  if (!identifier) return;
  const row = [kind, String(identifier), posix(file), String(location)];
  rows.set(row.join("\0"), row);
}

function walkFiles(directory, callback) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) walkFiles(path, callback);
    else callback(path);
  }
}

function identifierText(node, source) {
  if (ts.isIdentifier(node)) return node.text;
  if (ts.isStringLiteral(node) || ts.isNumericLiteral(node)) return node.text;
  if (ts.isComputedPropertyName(node)) return `[${node.expression.getText(source)}]`;
  return null;
}

function bindingNames(node) {
  if (ts.isIdentifier(node)) return [node];
  if (ts.isObjectBindingPattern(node) || ts.isArrayBindingPattern(node)) {
    return node.elements.flatMap((element) =>
      ts.isOmittedExpression(element) ? [] : bindingNames(element.name),
    );
  }
  return [];
}

function sourceInventory(file) {
  const text = readFileSync(file, "utf8");
  const extension = extname(file);
  const scriptKind = extension === ".tsx" || extension === ".jsx"
    ? ts.ScriptKind.TSX
    : extension === ".js" || extension === ".mjs" || extension === ".cjs"
      ? ts.ScriptKind.JS
      : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, scriptKind);
  const fileName = posix(file);

  function record(kind, nameNode) {
    const name = identifierText(nameNode, source);
    if (!name) return;
    const line = source.getLineAndCharacterOfPosition(nameNode.getStart(source)).line + 1;
    add(kind, name, file, `${fileName}:${line}`);
  }

  function visit(node) {
    if (ts.isVariableDeclaration(node) || ts.isParameter(node)) {
      for (const name of bindingNames(node.name)) record(ts.isParameter(node) ? "parameter" : "variable", name);
    } else if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) {
      if (node.name) record("function", node.name);
    } else if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
      if (node.name) record("class", node.name);
    } else if (ts.isInterfaceDeclaration(node)) record("interface", node.name);
    else if (ts.isTypeAliasDeclaration(node)) record("type", node.name);
    else if (ts.isEnumDeclaration(node)) record("enum", node.name);
    else if (ts.isEnumMember(node)) record("enum_member", node.name);
    else if (ts.isTypeParameterDeclaration(node)) record("type_parameter", node.name);
    else if (ts.isMethodDeclaration(node) || ts.isMethodSignature(node)) record("method", node.name);
    else if (ts.isPropertyDeclaration(node) || ts.isPropertySignature(node)) record("property", node.name);
    else if (ts.isGetAccessorDeclaration(node) || ts.isSetAccessorDeclaration(node)) record("accessor", node.name);
    else if (ts.isModuleDeclaration(node)) record("module", node.name);
    else if (ts.isImportClause(node) && node.name) record("import", node.name);
    else if (ts.isNamespaceImport(node)) record("import_namespace", node.name);
    else if (ts.isImportSpecifier(node)) {
      record("import_local", node.name);
      if (node.propertyName) record("import_source", node.propertyName);
    } else if (ts.isImportEqualsDeclaration(node)) record("import", node.name);
    else if (ts.isBindingElement(node) && node.propertyName) record("object_key", node.propertyName);
    else if (ts.isCatchClause(node) && node.variableDeclaration) {
      for (const name of bindingNames(node.variableDeclaration.name)) record("catch_variable", name);
    } else if (ts.isExportSpecifier(node)) {
      record("export_local", node.propertyName ?? node.name);
      if (node.propertyName) record("export_name", node.name);
    } else if (ts.isPropertyAssignment(node)) record("object_key", node.name);
    else if (ts.isShorthandPropertyAssignment(node)) record("object_key", node.name);
    else if (ts.isJsxAttribute(node)) record("jsx_attribute", node.name);

    if (ts.isPropertyAccessExpression(node) && node.expression.getText(source) === "process.env") {
      record("environment_variable", node.name);
    } else if (
      ts.isElementAccessExpression(node) &&
      (node.expression.getText(source) === "process.env" || node.expression.getText(source) === "import.meta.env") &&
      node.argumentExpression && ts.isStringLiteral(node.argumentExpression)
    ) {
      record("environment_variable", node.argumentExpression);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

function jsonInventory(file) {
  let value;
  try {
    value = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return;
  }
  const fileName = posix(file);
  const seen = new Set();
  function visit(current, path) {
    if (Array.isArray(current)) {
      for (const entry of current) visit(entry, `${path}[]`);
      return;
    }
    if (!current || typeof current !== "object") return;
    for (const [key, child] of Object.entries(current)) {
      const jsonPath = `${path}.${key}`;
      const dedupe = `${jsonPath}\0${key}`;
      if (!seen.has(dedupe)) {
        seen.add(dedupe);
        add("json_key", key, file, `${fileName}:${jsonPath}`);
      }
      visit(child, jsonPath);
    }
  }
  visit(value, "$");
}

function sqlInventory(file) {
  const text = readFileSync(file, "utf8");
  const fileName = posix(file);
  const addAt = (kind, name, offset) => {
    const line = text.slice(0, offset).split("\n").length;
    add(kind, name.replaceAll('"', ""), file, `${fileName}:${line}`);
  };
  const tablePattern = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?("?[\w.]+"?)\s*\(/gi;
  for (const match of text.matchAll(tablePattern)) {
    const open = match.index + match[0].lastIndexOf("(");
    let depth = 1;
    let quote = false;
    let end = open + 1;
    for (; end < text.length && depth; end++) {
      const char = text[end];
      if (char === '"' && text[end - 1] !== "\\") quote = !quote;
      if (quote) continue;
      if (char === "(") depth += 1;
      else if (char === ")") depth -= 1;
    }
    addAt("sql_table", match[1], match.index);
    const body = text.slice(open + 1, end - 1);
    const definitions = body.split(/,(?![^()]*\))/g);
    for (const definition of definitions) {
      const column = definition.match(/^\s*("?[A-Za-z_][\w$]*"?)\s+(?!CONSTRAINT\b|PRIMARY\b|FOREIGN\b|UNIQUE\b|CHECK\b)/i);
      if (!column || /^(CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK)\b/i.test(column[1])) continue;
      const localOffset = text.indexOf(definition, open + 1);
      addAt("sql_column", column[1], localOffset >= 0 ? localOffset : open + 1);
    }
  }
  const alterPattern = /ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?("?[\w.]+"?)\s+ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?("?[\w$]+"?)/gi;
  for (const match of text.matchAll(alterPattern)) addAt("sql_column", match[2], match.index);
  const droppedColumnPattern = /ALTER\s+TABLE\s+(?:IF\s+EXISTS\s+)?("?[\w.]+"?)\s+DROP\s+COLUMN\s+(?:IF\s+EXISTS\s+)?("?[\w$]+"?)/gi;
  for (const match of text.matchAll(droppedColumnPattern)) addAt("sql_column", match[2], match.index);
  const renamedColumnPattern = /ALTER\s+TABLE\s+("?[\w.]+"?)\s+RENAME\s+COLUMN\s+("?[\w$]+"?)\s+TO\s+("?[\w$]+"?)/gi;
  for (const match of text.matchAll(renamedColumnPattern)) {
    addAt("sql_column", match[2], match.index);
    addAt("sql_column", match[3], match.index);
  }
  const droppedTablePattern = /DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?("?[\w.]+"?)/gi;
  for (const match of text.matchAll(droppedTablePattern)) addAt("sql_table", match[1], match.index);
  const indexPattern = /CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?("?[\w$]+"?)\s+ON\s+("?[\w.]+"?)/gi;
  for (const match of text.matchAll(indexPattern)) {
    addAt("sql_index", match[1], match.index);
    addAt("sql_table_reference", match[2], match.index);
  }
  const objectPatterns = [
    ["sql_constraint", /CONSTRAINT\s+("?[A-Za-z_][\w$]*"?)/gi],
    ["sql_function", /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+("?[A-Za-z_][\w$]*"?)/gi],
    ["sql_trigger", /CREATE\s+TRIGGER\s+("?[A-Za-z_][\w$]*"?)/gi],
    ["sql_type", /CREATE\s+TYPE\s+("?[A-Za-z_][\w$]*"?)/gi],
    ["sql_view", /CREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+("?[A-Za-z_][\w$]*"?)/gi],
    ["sql_sequence", /CREATE\s+SEQUENCE\s+("?[A-Za-z_][\w$]*"?)/gi],
    ["sql_policy", /CREATE\s+POLICY\s+("?[A-Za-z_][\w$]*"?)/gi],
  ];
  for (const [kind, pattern] of objectPatterns) {
    for (const match of text.matchAll(pattern)) addAt(kind, match[1], match.index);
  }
}

function shellInventory(file) {
  const text = readFileSync(file, "utf8");
  const fileName = posix(file);
  const patterns = [
    ["shell_variable_declaration", /(?:^|[;\s])(?:local|readonly|export)?\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)/gm],
    ["shell_variable_declaration", /\bfor\s+([A-Za-z_][A-Za-z0-9_]*)\s+in\b/g],
    ["shell_variable_declaration", /\bread\s+(?:-[A-Za-z]+\s+)*([A-Za-z_][A-Za-z0-9_]*)/g],
    ["shell_variable_reference", /\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g],
  ];
  for (const [kind, pattern] of patterns) {
    for (const match of text.matchAll(pattern)) {
      const offset = match.index + match[0].indexOf(match[1]);
      const line = text.slice(0, offset).split("\n").length;
      add(kind, match[1], file, `${fileName}:${line}`);
    }
  }
}

function cssInventory(file) {
  const text = readFileSync(file, "utf8");
  const fileName = posix(file);
  const patterns = [
    ["css_variable_declaration", /(--[A-Za-z_][\w-]*)\s*:/g],
    ["css_variable_reference", /var\(\s*(--[A-Za-z_][\w-]*)/g],
    ["css_class_selector", /(?:^|[^\w-])\.([A-Za-z_][\w-]*)/gm],
    ["css_id_selector", /#([A-Za-z_][\w-]*)/g],
  ];
  for (const [kind, pattern] of patterns) {
    for (const match of text.matchAll(pattern)) {
      const offset = match.index + match[0].lastIndexOf(match[1]);
      const line = text.slice(0, offset).split("\n").length;
      add(kind, match[1], file, `${fileName}:${line}`);
    }
  }
}

function yamlInventory(file) {
  const text = readFileSync(file, "utf8");
  const fileName = posix(file);
  for (const [index, line] of text.split("\n").entries()) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_.-]*)\s*:/);
    if (match) add("yaml_key", match[1], file, `${fileName}:${index + 1}`);
    for (const anchor of line.matchAll(/(?:^|\s)[&*]([A-Za-z_][A-Za-z0-9_-]*)\b/g)) {
      add("yaml_anchor", anchor[1], file, `${fileName}:${index + 1}`);
    }
  }
}

function dockerInventory(file) {
  const text = readFileSync(file, "utf8");
  const fileName = posix(file);
  for (const [index, line] of text.split("\n").entries()) {
    const match = line.match(/^\s*(?:ARG|ENV)\s+([A-Za-z_][A-Za-z0-9_]*)/i);
    if (match) add("environment_variable", match[1], file, `${fileName}:${index + 1}`);
  }
}

function pythonInventory(file) {
  const source = String.raw`
import ast, json, sys
tree = ast.parse(open(sys.argv[1], encoding="utf-8").read(), filename=sys.argv[1])
rows = []
for node in ast.walk(tree):
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
        rows.append(["python_function", node.name, node.lineno])
        args = node.args
        for arg in args.posonlyargs + args.args + args.kwonlyargs:
            rows.append(["python_parameter", arg.arg, arg.lineno])
        if args.vararg: rows.append(["python_parameter", args.vararg.arg, args.vararg.lineno])
        if args.kwarg: rows.append(["python_parameter", args.kwarg.arg, args.kwarg.lineno])
    elif isinstance(node, ast.ClassDef):
        rows.append(["python_class", node.name, node.lineno])
    elif isinstance(node, ast.Name) and isinstance(node.ctx, (ast.Store, ast.Param)):
        rows.append(["python_variable", node.id, node.lineno])
    elif isinstance(node, ast.alias):
        rows.append(["python_import", node.asname or node.name.split(".")[0], node.lineno])
print(json.dumps(rows))
`;
  const result = spawnSync("python3", ["-c", source, file], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`Could not parse Python identifiers in ${posix(file)}: ${result.stderr.trim()}`);
  }
  for (const [kind, name, line] of JSON.parse(result.stdout)) {
    add(kind, name, file, `${posix(file)}:${line}`);
  }
}

function htmlInventory(file) {
  const text = readFileSync(file, "utf8");
  const fileName = posix(file);
  for (const match of text.matchAll(/\b(class|id)\s*=\s*(["'])(.*?)\2/gs)) {
    const line = text.slice(0, match.index).split("\n").length;
    const kind = match[1] === "class" ? "html_class" : "html_id";
    for (const name of match[3].split(/\s+/).filter(Boolean)) {
      add(kind, name, file, `${fileName}:${line}`);
    }
  }
}

walkFiles(root, (file) => {
  const extension = extname(file);
  if (supportedCode.has(extension)) sourceInventory(file);
  else if (extension === ".json") jsonInventory(file);
  else if (extension === ".py") pythonInventory(file);
  else if (extension === ".html") htmlInventory(file);
  else if (extension === ".sql") sqlInventory(file);
  else if (extension === ".sh") shellInventory(file);
  else if (extension === ".css" || extension === ".scss") cssInventory(file);
  else if (extension === ".yaml" || extension === ".yml") yamlInventory(file);
  else if (file.endsWith("Dockerfile")) dockerInventory(file);
  else if (file.endsWith(".env.example")) {
    const text = readFileSync(file, "utf8");
    for (const [index, line] of text.split("\n").entries()) {
      const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=/);
      if (match) add("environment_variable", match[1], file, `${posix(file)}:${index + 1}`);
    }
  }
});

const output = resolve(root, "docs/NAMING_INVENTORY.tsv");
const sorted = [...rows.values()].sort((left, right) =>
  left[2].localeCompare(right[2]) || left[3].localeCompare(right[3]) || left[0].localeCompare(right[0]) || left[1].localeCompare(right[1]),
);
const escape = (value) => value.replaceAll("\t", " ").replaceAll("\n", " ");
writeFileSync(output, ["kind\tidentifier\tsource\tlocation", ...sorted.map((row) => row.map(escape).join("\t")), ""].join("\n"));
console.log(`Wrote ${sorted.length} identifier entries to ${posix(output)}`);
