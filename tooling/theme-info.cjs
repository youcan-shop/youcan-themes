const fs = require("fs");
const path = require("path");

const THEMES = path.resolve(__dirname, "..", "themes");

for (const theme of fs.readdirSync(THEMES)) {
  const file = path.join(THEMES, theme, "config", "settings_schema.json");

  if (!fs.existsSync(file)) continue;

  const { version } = JSON.parse(fs.readFileSync(path.join(THEMES, theme, "package.json"), "utf8"));

  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/("theme_version":\s*")[^"]*"/, `$1${version}"`));
}
