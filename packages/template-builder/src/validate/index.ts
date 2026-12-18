import type { Template } from "../schema/types";
import { textFields } from "../variables";
import { validateAuthentication } from "./authentication";
import { codes, type Code } from "./codes";
import { MESSAGES } from "./messages";
import { validateStandard } from "./standard";
import { placeholders } from "./text";
import type {
  Context,
  Issue,
  IssueParams,
  ValidateOptions,
  ValidationResult,
} from "./types";

const SHORTENERS = [
  "bit.ly",
  "goo.gl",
  "tinyurl.com",
  "ow.ly",
  "short.url",
  "shorte.st",
  "short.gs",
];
const TTL_RANGE = {
  AUTHENTICATION: [30, 900],
  UTILITY: [30, 43200],
  MARKETING: [43200, 2592000],
} as const;
const CATEGORIES = ["MARKETING", "UTILITY", "AUTHENTICATION"];

/** Checks a template against the rules WhatsApp applies before review. */
export function validate(
  template: Template,
  options: ValidateOptions = {},
): ValidationResult {
  const issues: Issue[] = [];
  const disabled = new Set(options.disable);
  const catalog = MESSAGES[options.locale ?? "en"] ?? MESSAGES.en;
  const ctx: Context = {
    report: (code, path, params = {}) => {
      if (disabled.has(code)) return;
      const message = (options.messages?.[code] ?? catalog[code])(params);
      issues.push({ code, path, message, params, severity: codes[code] });
    },
    options: {
      shortenerDomains: options.shortenerDomains ?? SHORTENERS,
      limitedTimeOfferTextLimit: options.limitedTimeOfferTextLimit ?? 16,
      carouselCardBodyLimit: options.carouselCardBodyLimit ?? 160,
    },
  };

  const shapeError = checkShape(template);
  if (shapeError) {
    ctx.report("SCHEMA_INVALID", shapeError.path, shapeError.params);
    return { valid: false, issues };
  }

  const { report } = ctx;
  if (template.name.trim() === "") report("NAME_REQUIRED", "name");
  else if (!/^[a-z0-9_]+$/.test(template.name)) report("NAME_INVALID", "name");
  if (template.name.length > 512) report("NAME_TOO_LONG", "name", { max: 512 });
  if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(template.language))
    report("LANGUAGE_INVALID", "language");

  const ttl = template.messageSendTtlSeconds;
  if (ttl !== undefined) {
    const [min, max] = TTL_RANGE[template.category];
    if (ttl < min || ttl > max)
      report("TTL_OUT_OF_RANGE", "messageSendTtlSeconds", {
        category: template.category,
        min,
        max,
      });
  }

  if (template.category === "AUTHENTICATION")
    validateAuthentication(template, ctx);
  else {
    validateVariables(template, ctx);
    validateStandard(template, ctx);
  }

  return { valid: !issues.some((issue) => issue.severity === "error"), issues };
}

function validateVariables(template: Template, { report }: Context) {
  if (template.category === "AUTHENTICATION") return;
  const declared = template.variables ?? {};
  const used = new Set<string>();

  for (const field of textFields(template)) {
    const seen = new Set<string>();
    for (const p of placeholders(field.text)) {
      if (!p.valid || p.name.length > 32) {
        report("PLACEHOLDER_INVALID", field.path, { placeholder: p.raw });
        continue;
      }
      if (seen.has(p.name))
        report("PLACEHOLDER_DUPLICATED", field.path, { placeholder: p.raw });
      seen.add(p.name);
      used.add(p.name);
      if (!(p.name in declared))
        report("VARIABLE_NOT_DECLARED", `variables.${p.name}`, {
          name: p.name,
        });
    }
  }

  for (const [name, variable] of Object.entries(declared)) {
    if (!variable.example?.trim())
      report("VARIABLE_MISSING_EXAMPLE", `variables.${name}.example`, { name });
    if (!used.has(name))
      report("VARIABLE_UNUSED", `variables.${name}`, { name });
  }
}

function checkShape(
  template: unknown,
): { path: string; params: IssueParams } | undefined {
  const t = template as Record<string, unknown> | null;
  if (typeof t !== "object" || t === null)
    return { path: "", params: { reason: "object" } };
  for (const field of ["name", "language"]) {
    if (typeof t[field] !== "string")
      return { path: field, params: { reason: "string", field } };
  }
  if (!CATEGORIES.includes(t.category as string))
    return { path: "category", params: { reason: "category" } };
  if (t.category === "AUTHENTICATION") {
    const button = t.button as Record<string, unknown> | undefined;
    if (button?.type !== "OTP")
      return { path: "button", params: { reason: "otpButton" } };
    return undefined;
  }
  if (typeof (t.body as Record<string, unknown> | undefined)?.text !== "string")
    return {
      path: "body.text",
      params: { reason: "string", field: "body.text" },
    };
  const buttons = t.buttons ?? [];
  if (
    !Array.isArray(buttons) ||
    buttons.some((b) => typeof b?.type !== "string")
  )
    return { path: "buttons", params: { reason: "buttons" } };
  return undefined;
}

export { codes, type Code };
export type { Locale, Messages } from "./messages";
export type {
  Issue,
  IssueParams,
  Severity,
  ValidateOptions,
  ValidationResult,
} from "./types";
