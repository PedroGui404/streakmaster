const fs = require("fs");
const path = require("path");

/**
 * Caminho fixo da pasta do projeto (onde está este ficheiro).
 * Evita falhar quando o CWD do processo não é a raiz do repo (comum no Windows).
 */
const PROJECT_ROOT = __dirname;

function loadDotenvFile(filename) {
  const full = path.join(PROJECT_ROOT, filename);
  if (!fs.existsSync(full)) {
    return;
  }
  require("dotenv").config({ path: full, override: true });
}

/**
 * Lê .env à mão se as variáveis ainda não estiverem em process.env (BOM, CRLF, etc.).
 */
function parseEnvManually(filename) {
  const full = path.join(PROJECT_ROOT, filename);
  if (!fs.existsSync(full)) {
    return {};
  }
  const text = fs.readFileSync(full, "utf8").replace(/^\uFEFF/, "");
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eq = trimmed.indexOf("=");
    if (eq === -1) {
      continue;
    }
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function resolveGroqApiKey() {
  loadDotenvFile(".env");
  loadDotenvFile(".env.local");

  let key =
    process.env.EXPO_PUBLIC_GROQ_API_KEY?.trim() ||
    process.env.EXPO_PUBLIC_AI_API_KEY?.trim() ||
    process.env.GROQ_API_KEY?.trim() ||
    "";

  if (!key) {
    const manual = { ...parseEnvManually(".env"), ...parseEnvManually(".env.local") };
    key =
      manual.EXPO_PUBLIC_GROQ_API_KEY?.trim() ||
      manual.EXPO_PUBLIC_AI_API_KEY?.trim() ||
      manual.GROQ_API_KEY?.trim() ||
      "";
  }

  return key;
}

module.exports = () => {
  const appJson = require("./app.json");
  const groqApiKey = resolveGroqApiKey();

  return {
    expo: {
      ...appJson.expo,
      extra: {
        groqApiKey,
      },
    },
  };
};
