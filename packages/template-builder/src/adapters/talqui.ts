import type {
  AuthenticationTemplate,
  Button,
  Header,
  StandardTemplate,
  Template,
  Variables,
} from "../schema/types";
import { placeholders } from "../validate/text";
import { replacePlaceholders } from "../variables";
import { localeFor } from "../preview/locale";
import { defineAdapter, unsupported } from "./types";

export type TalquiOptions = {
  /** Default: `$TALQUI_TENANT_ID`. */
  tenantId?: string;
  /** WhatsApp channel the template belongs to. Default: `whatsapp-cloud`. */
  channel?: "whatsapp-cloud" | "whatsapp-gup";
  /** Channel connection ID. Default: `$TALQUI_CHANNEL_ID`. */
  channelId?: string;
  /** `operator` sends `Bearer <token>`, `pluginConnection` sends `PluginConnection <token>`. Default: `operator`. */
  auth?: "operator" | "pluginConnection";
  /** Default: `$TALQUI_TOKEN`. */
  token?: string;
};

const NAME = "talqui";
// What Meta sends for a pt_BR authentication template, the same texts the preview shows.
const PT = localeFor("pt_BR");
const AUTHENTICATION_TEXT = {
  code: PT.authenticationBody.replace("{code}", "{{code}}"),
  security: ` ${PT.securityRecommendation}`,
  expiration: (minutes: number) =>
    PT.codeExpiration.replace("{minutes}", String(minutes)),
};
const SAMPLE_CODE = "123456";
const EMPTY_HEADER = {
  type: null,
  content: {},
  preview: "",
  text: "",
  variables: [],
};
const CHANNELS = {
  "whatsapp-cloud": "urn:talqui:whatsapp-cloud:0",
  "whatsapp-gup": "urn:talqui:whatsapp-gup:0",
};

export type TalquiModelOptions = Pick<TalquiOptions, "channel">;

/**
 * The template as a Talqui campaign model: the fields of the creation request that describe
 * the template itself. `toRequests` adds the channel and the request around it.
 */
export function toTalquiModel(
  template: Template,
  { channel = "whatsapp-cloud" }: TalquiModelOptions = {},
) {
  if (template.language !== "pt_BR")
    unsupported(NAME, "language", `The ${template.language} language`);
  if (template.messageSendTtlSeconds !== undefined)
    unsupported(NAME, "messageSendTtlSeconds", "A message TTL");
  if (template.category === "AUTHENTICATION" && channel === "whatsapp-gup")
    unsupported(NAME, "category", "Authentication on the whatsapp-gup channel");
  return {
    // Talqui slugifies the name (dropping `_`) and turns `-` back into `_` for Meta.
    campaignModelName: template.name.replaceAll("_", "-"),
    campaignModelType: template.category,
    campaignModelGatewayMeta:
      template.category !== "AUTHENTICATION" && template.displayFormat
        ? { displayFormat: template.displayFormat }
        : {},
    campaignModelSlots:
      template.category === "AUTHENTICATION"
        ? authentication(template)
        : standard(template),
  };
}

/** Talqui: `POST /v1/tenants/{tenantID}/campaigns-models`. */
export const talqui = defineAdapter<TalquiOptions>({
  name: NAME,
  toRequests(
    template,
    {
      tenantId = "$TALQUI_TENANT_ID",
      channel = "whatsapp-cloud",
      channelId = "$TALQUI_CHANNEL_ID",
      auth = "operator",
      token = "$TALQUI_TOKEN",
    },
  ) {
    const model = toTalquiModel(template, { channel });
    return [
      {
        method: "POST",
        url: `https://services-api.talqui.chat/v1/tenants/${tenantId}/campaigns-models`,
        headers: {
          Authorization: `${auth === "operator" ? "Bearer" : "PluginConnection"} ${token}`,
          "Content-Type": "application/json",
        },
        body: {
          campaignModelName: model.campaignModelName,
          campaignModelType: model.campaignModelType,
          campaignModelChannel: CHANNELS[channel],
          campaignModelChannelID: channelId,
          campaignModelMeta: { allowedToStartSession: "denied" },
          campaignModelGatewayMeta: model.campaignModelGatewayMeta,
          campaignModelSlots: model.campaignModelSlots,
        },
      },
    ];
  },
});

// Talqui writes placeholders with inner spaces: `{{ name }}`.
const spaced = (text: string) =>
  replacePlaceholders(text, (name) => `{{ ${name} }}`);

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Same palette and pick as the app's editor, so variable chips get their background color.
const CHIP_COLORS = [
  "ab7df6",
  "7f8fa4",
  "26c1c9",
  "fd7b1f",
  "e0102b",
  "40b630",
  "0079c4",
];
const chipColor = (name: string) =>
  CHIP_COLORS[
    [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) %
      CHIP_COLORS.length
  ];

const MARKS: [RegExp, string, string][] = [
  [/\*([^*\n]+)\*/g, "strong", "t-attribute-bold"],
  [/_([^_\n]+)_/g, "em", "t-attribute-italic"],
  [/~([^~\n]+)~/g, "s", "t-attribute-strike"],
];

// The app's editor (Tiptap) loads `content`, not `text`: one <p>, lines joined by <br>,
// WhatsApp formatting as marks and variables as <span class="variable">.
const editorHtml = (text: string, variables: Variables = {}) => {
  const names: string[] = [];
  // Variables become underscore-free tokens first, so `_` in their names is not read as italic.
  let html = replacePlaceholders(
    escapeHtml(text),
    (name) => `\uE000${names.push(name) - 1}\uE000`,
  );
  for (const [pattern, tag, className] of MARKS)
    html = html.replace(pattern, `<${tag} class="${className}">$1</${tag}>`);
  html = html.replace(/\uE000(\d+)\uE000/g, (_, index: string) => {
    const name = names[Number(index)] ?? "";
    return `<span class="variable" data-type="variable" data-id="${name}" data-key="${name}" data-label="${name}" data-default-value="${escapeHtml(variables[name]?.example ?? "")}" style="background-color: #${chipColor(name)};">${name}</span>`;
  });
  return `<p>${html.replace(/\n/g, "<br>")}</p>`;
};

// Text headers keep the editor document as Tiptap JSON.
const editorDoc = (text: string, variables: Variables = {}) => ({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: text
        .split(/(\{\{.*?\}\})/)
        .filter(Boolean)
        .map((part) => {
          const name = /^\{\{(.*?)\}\}$/.exec(part)?.[1];
          return name
            ? {
                type: "variable",
                attrs: {
                  id: name,
                  key: name,
                  label: name,
                  defaultValue: variables[name]?.example ?? "",
                },
              }
            : { type: "text", text: part };
        }),
    },
  ],
});

const slotVariables = (text: string, variables: Variables = {}) =>
  [...new Set(placeholders(text).map((p) => p.name))].map((name) => ({
    id: name,
    key: name,
    type: "text",
    fallback: variables[name]?.example,
  }));

function standard(t: StandardTemplate) {
  if (t.limitedTimeOffer)
    unsupported(NAME, "limitedTimeOffer", "A limited-time offer");
  if (t.carousel) unsupported(NAME, "carousel", "A carousel");
  if (t.callPermissionRequest)
    unsupported(NAME, "callPermissionRequest", "A call permission request");
  return {
    header: header(t),
    body: {
      content: editorHtml(t.body.text, t.variables),
      text: spaced(t.body.text),
      variables: slotVariables(t.body.text, t.variables),
    },
    buttons: (t.buttons ?? []).map((b, index) =>
      button(b, t.variables, `buttons.${index}`),
    ),
    footer: t.footer ? { text: t.footer.text } : {},
  };
}

function header({ header: h, variables }: StandardTemplate) {
  if (!h) return EMPTY_HEADER;
  if (h.type === "TEXT")
    return {
      type: "text",
      content: editorDoc(h.text, variables),
      preview: editorHtml(h.text, variables),
      text: spaced(h.text),
      variables: slotVariables(h.text, variables),
    };
  if (h.type === "IMAGE" || h.type === "VIDEO" || h.type === "DOCUMENT") {
    const type = h.type.toLowerCase();
    return {
      ...EMPTY_HEADER,
      type,
      variables: [{ id: "header", key: "header", type, fallback: h.url }],
    };
  }
  return unsupported(NAME, "header", `A ${h.type} header`);
}

function button(b: Button, variables: Variables = {}, path: string) {
  switch (b.type) {
    case "QUICK_REPLY":
    case "ORDER_DETAILS":
      return { type: b.type, text: b.text };
    case "URL": {
      // Talqui stores a dynamic URL as a positional `{{1}}` plus its sample value.
      const [param] = placeholders(b.url);
      return {
        type: b.type,
        text: b.text,
        url: param ? b.url.replace(param.raw, "{{1}}") : b.url,
        example: param ? [variables[param.name]?.example ?? ""] : undefined,
      };
    }
    case "PHONE_NUMBER":
      return { type: b.type, text: b.text, phone_number: b.phoneNumber };
    case "VOICE_CALL":
      return { type: b.type, text: b.text, ttl_minutes: b.ttlMinutes };
    case "COPY_CODE":
      return { type: b.type, example: [b.example] };
    default:
      return unsupported(NAME, path, `The ${b.type} button`);
  }
}

function authentication(t: AuthenticationTemplate) {
  if (t.button.otpType !== "COPY_CODE")
    unsupported(NAME, "button.otpType", `The ${t.button.otpType} OTP button`);
  const security = t.body?.addSecurityRecommendation === true;
  const minutes = t.footer?.codeExpirationMinutes;
  const text =
    AUTHENTICATION_TEXT.code + (security ? AUTHENTICATION_TEXT.security : "");
  const variables = { code: { example: SAMPLE_CODE } };
  return {
    header: EMPTY_HEADER,
    // Meta writes the authentication body; the slot holds the same text for display, with the code as a variable.
    body: {
      content: editorHtml(text, variables),
      text: spaced(text),
      variables: slotVariables(text, variables),
      addSecurityRecommendation: security,
    },
    buttons: [
      {
        type: "OTP",
        otp_type: "COPY_CODE",
        ...(t.button.text && { text: t.button.text }),
      },
    ],
    footer:
      minutes === undefined
        ? {}
        : {
            text: AUTHENTICATION_TEXT.expiration(minutes),
            codeExpirationMinutes: minutes,
          },
  };
}

/** Something `fromTalqui` could not read back as it is. */
export type TalquiIssue = { path: string; message: string };

type TalquiVariable = { key?: string; fallback?: unknown };
type TalquiSlot = {
  type?: string | null;
  text?: string;
  variables?: TalquiVariable[];
  [key: string]: unknown;
};

/** A campaign model as Talqui returns it. Only the fields `fromTalqui` reads. */
export type TalquiModel = {
  campaignModelName: string;
  campaignModelType: string;
  campaignModelGatewayMeta?: { displayFormat?: string } | null;
  campaignModelSlots?: {
    header?: TalquiSlot;
    body?: TalquiSlot & { addSecurityRecommendation?: boolean };
    footer?: { text?: string; codeExpirationMinutes?: number };
    buttons?: Record<string, unknown>[] | Record<string, never>;
  };
};

/**
 * Reads a Talqui campaign model back into a template, the inverse of `toTalquiModel`.
 * What cannot be read as it is comes back in `issues` instead of being guessed or dropped.
 */
export function fromTalqui(model: TalquiModel): {
  template: Template;
  issues: TalquiIssue[];
} {
  const issues: TalquiIssue[] = [];
  const slots = model.campaignModelSlots ?? {};
  const base = {
    name: model.campaignModelName.replaceAll("-", "_"),
    language: "pt_BR",
  };

  if (model.campaignModelType === "AUTHENTICATION") {
    const minutes = slots.footer?.codeExpirationMinutes;
    const button = Array.isArray(slots.buttons)
      ? slots.buttons.find((b) => b.type === "OTP")
      : undefined;
    const label = typeof button?.text === "string" ? button.text : undefined;
    return {
      template: {
        ...base,
        category: "AUTHENTICATION",
        body: {
          addSecurityRecommendation:
            slots.body?.addSecurityRecommendation === true,
        },
        ...(typeof minutes === "number" && {
          footer: { codeExpirationMinutes: minutes },
        }),
        button: {
          type: "OTP",
          otpType: "COPY_CODE",
          ...(label && { text: label }),
        },
      },
      issues,
    };
  }

  const variables: Variables = {};
  const read = (slot: TalquiSlot | undefined, path: string) => {
    const text = compact(slot?.text ?? "");
    for (const p of placeholders(text)) {
      if (!p.valid)
        issues.push({
          path,
          message: `The variable name "${p.name}" uses characters outside a-z, 0-9 and _.`,
        });
      const found = slot?.variables?.find((v) => v.key?.trim() === p.name);
      if (!found)
        issues.push({
          path,
          message: `No example value for the variable "${p.name}".`,
        });
      variables[p.name] ??= { example: String(found?.fallback ?? "") };
    }
    return text;
  };

  const template: StandardTemplate = {
    ...base,
    category: model.campaignModelType === "MARKETING" ? "MARKETING" : "UTILITY",
    body: { text: read(slots.body, "body") },
  };
  if (
    model.campaignModelType !== "MARKETING" &&
    model.campaignModelType !== "UTILITY"
  )
    issues.push({
      path: "category",
      message: `Unknown category "${model.campaignModelType}", read as UTILITY.`,
    });

  const header = readHeader(slots.header, read, issues);
  if (header) template.header = header;
  if (slots.footer?.text) template.footer = { text: slots.footer.text };

  const buttons = (Array.isArray(slots.buttons) ? slots.buttons : []).flatMap(
    (b, index) => readButton(b, `buttons.${index}`, variables, issues),
  );
  if (buttons.length) template.buttons = buttons;
  if (model.campaignModelGatewayMeta?.displayFormat === "ORDER_DETAILS")
    template.displayFormat = "ORDER_DETAILS";
  if (Object.keys(variables).length) template.variables = variables;
  return { template, issues };
}

// Talqui accepts `{{ name }}` and `{{name}}`.
const compact = (text: string) =>
  replacePlaceholders(text, (name) => `{{${name.trim()}}}`);

function readHeader(
  slot: TalquiSlot | undefined,
  read: (slot: TalquiSlot, path: string) => string,
  issues: TalquiIssue[],
): Header | undefined {
  if (!slot?.type) return undefined;
  if (slot.type === "text")
    return { type: "TEXT", text: read(slot, "header.text") };
  if (
    slot.type === "image" ||
    slot.type === "video" ||
    slot.type === "document"
  ) {
    const url = slot.variables?.find((v) => v.key === "header")?.fallback;
    if (typeof url !== "string" || !url)
      issues.push({
        path: "header.url",
        message: "The header has no sample file.",
      });
    return {
      type: slot.type.toUpperCase() as "IMAGE" | "VIDEO" | "DOCUMENT",
      url: typeof url === "string" ? url : "",
    };
  }
  issues.push({
    path: "header",
    message: `Unknown header type "${slot.type}".`,
  });
  return undefined;
}

function readButton(
  b: Record<string, unknown>,
  path: string,
  variables: Variables,
  issues: TalquiIssue[],
): Button[] {
  const text = typeof b.text === "string" ? b.text : "";
  switch (b.type) {
    case "QUICK_REPLY":
    case "ORDER_DETAILS":
      return [{ type: b.type, text }];
    case "URL": {
      const url = typeof b.url === "string" ? b.url : "";
      // A positional `{{1}}` is a dynamic URL; its sample is in `example`, as an array or a string.
      if (!/\{\{\s*1\s*\}\}/.test(url)) return [{ type: "URL", text, url }];
      const name = `url_${Number(path.split(".")[1]) + 1}`;
      const example = Array.isArray(b.example) ? b.example[0] : b.example;
      variables[name] = { example: typeof example === "string" ? example : "" };
      return [
        {
          type: "URL",
          text,
          url: url.replace(/\{\{\s*1\s*\}\}/, `{{${name}}}`),
        },
      ];
    }
    case "PHONE_NUMBER":
      return [
        {
          type: "PHONE_NUMBER",
          text,
          phoneNumber: typeof b.phone_number === "string" ? b.phone_number : "",
        },
      ];
    case "VOICE_CALL":
      return [
        {
          type: "VOICE_CALL",
          text,
          ...(typeof b.ttl_minutes === "number" && {
            ttlMinutes: b.ttl_minutes,
          }),
        },
      ];
    case "COPY_CODE": {
      const example = Array.isArray(b.example) ? b.example[0] : b.example;
      return [
        {
          type: "COPY_CODE",
          example: typeof example === "string" ? example : "",
        },
      ];
    }
    default:
      issues.push({
        path,
        message: `Unknown button type "${String(b.type)}".`,
      });
      return [];
  }
}
