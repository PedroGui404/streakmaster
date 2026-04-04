import Constants from "expo-constants";

/** API OpenAI-compatible da Groq: https://console.groq.com/docs/openai */
const DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";

/** Modelo na Groq (lista: https://console.groq.com/docs/models) */
export const AI_MODEL_ID = "openai/gpt-oss-20b";

const CLASSIFIER_SYSTEM_MESSAGE =
  "Você é um classificador. Classifique o objetivo de hábito do usuário em apenas UMA palavra que represente a categoria geral (ex: Leitura, Esporte, Saúde, Estudos, Finanças). Retorne EXATAMENTE APENAS a palavra, sem pontuação, sem aspas e sem texto extra.";

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null | Array<{ type?: string; text?: string }>;
      /** GPT-OSS na Groq: quando include_reasoning é true, o texto pode vir aqui. */
      reasoning?: string | null;
    };
    finish_reason?: string | null;
  }>;
  error?: { message?: string };
};

function getExtraGroqKey(): string | undefined {
  const tryExtra = (extra: unknown): string | undefined => {
    if (!extra || typeof extra !== "object") {
      return undefined;
    }
    const key = (extra as { groqApiKey?: string }).groqApiKey;
    return typeof key === "string" && key.trim().length > 0 ? key.trim() : undefined;
  };

  const fromExpoConfig = tryExtra(Constants.expoConfig?.extra);
  if (fromExpoConfig) {
    return fromExpoConfig;
  }

  const manifest = Constants.manifest as { extra?: { groqApiKey?: string } } | null;
  return tryExtra(manifest?.extra);
}

function getApiKey(): string | undefined {
  const fromExtra = getExtraGroqKey();
  if (fromExtra) {
    return fromExtra;
  }
  const groqKey = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (typeof groqKey === "string" && groqKey.trim().length > 0) {
    return groqKey.trim();
  }
  const legacy = process.env.EXPO_PUBLIC_AI_API_KEY;
  return typeof legacy === "string" && legacy.trim().length > 0 ? legacy.trim() : undefined;
}

function getBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_AI_BASE_URL;
  const base =
    typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : DEFAULT_BASE_URL;
  return base.replace(/\/$/, "");
}

function getModelId(): string {
  const raw = process.env.EXPO_PUBLIC_AI_MODEL;
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim();
  }
  return AI_MODEL_ID;
}

export function normalizeCategoryLabel(raw: string): string {
  const token =
    raw
      .trim()
      .split(/\s+/)[0]
      ?.replace(/^["'`«»]+|["'`«»]+$/g, "")
      .replace(/[.,;:!?]+$/g, "") ?? "";

  if (!token) {
    return "Geral";
  }

  return (
    token.charAt(0).toLocaleUpperCase("pt-BR") +
    token.slice(1).toLocaleLowerCase("pt-BR")
  );
}

/**
 * Classifica o texto do objetivo via API compatível com OpenAI.
 * Por defeito: Groq (`EXPO_PUBLIC_GROQ_API_KEY`, base `https://api.groq.com/openai/v1`).
 * Opcional: `EXPO_PUBLIC_AI_BASE_URL` + `EXPO_PUBLIC_AI_API_KEY` (ex.: OpenRouter).
 * Opcional: `EXPO_PUBLIC_AI_MODEL` para outro modelo na mesma API.
 */
export async function classifyHabitObjective(
  userObjectiveText: string,
): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    if (__DEV__) {
      console.warn(
        "[StreakMaster IA] Chave ausente. Use EXPO_PUBLIC_GROQ_API_KEY no .env e reinicie com: npx expo start -c",
      );
    }
    return "Geral";
  }

  const text = userObjectiveText.trim();
  if (!text) {
    return "Geral";
  }

  const baseUrl = getBaseUrl();
  const url = `${baseUrl}/chat/completions`;
  const modelId = getModelId();

  const payload: Record<string, unknown> = {
    model: modelId,
    messages: [
      { role: "system", content: CLASSIFIER_SYSTEM_MESSAGE },
      { role: "user", content: text },
    ],
    max_tokens: 128,
    temperature: 0.2,
  };

  /**
   * GPT-OSS (Groq): sem isto, a resposta vai para `message.reasoning` e `content` fica vazio;
   * com max_tokens baixo estoura `finish_reason: length` antes da palavra final.
   * @see https://console.groq.com/docs/reasoning#gptoss-models
   */
  if (modelId.includes("gpt-oss")) {
    payload.include_reasoning = false;
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as ChatCompletionResponse;

  if (!response.ok) {
    const msg = data.error?.message ?? response.statusText;
    if (__DEV__) {
      console.warn("[StreakMaster IA] HTTP", response.status, msg);
    }
    throw new Error(`AI API error: ${msg}`);
  }

  const rawMessage = data.choices?.[0]?.message;
  const rawContent = rawMessage?.content;

  let textOut: string | undefined;
  if (typeof rawContent === "string") {
    textOut = rawContent;
  } else if (Array.isArray(rawContent)) {
    const textPart = rawContent.find(
      (p): p is { type?: string; text?: string } =>
        typeof p === "object" && p !== null && "text" in p,
    );
    textOut = textPart?.text;
  }

  if (typeof textOut !== "string" || !textOut.trim()) {
    if (__DEV__) {
      const fr = data.choices?.[0]?.finish_reason;
      console.warn(
        "[StreakMaster IA] Resposta sem texto (finish_reason:",
        fr,
        "):",
        JSON.stringify(data).slice(0, 600),
      );
    }
    return "Geral";
  }

  return normalizeCategoryLabel(textOut);
}
