import type { CarouselCard, StandardTemplate } from "../schema/types";
import { validateButtons } from "./buttons";
import type { Context } from "./types";
import {
  countEmoji,
  countWords,
  hasAdjacentPlaceholders,
  hasMarkup,
  length,
  placeholders,
  startsOrEndsWithPlaceholder,
} from "./text";

const EMOJI_LIMIT = { MARKETING: 10, UTILITY: 6 } as const;

export function validateStandard(template: StandardTemplate, ctx: Context) {
  const { report } = ctx;
  const { header, body, footer, buttons, limitedTimeOffer, carousel } =
    template;

  if (header) {
    if (header.type === "TEXT") {
      const text = header.text;
      if (text.trim() === "") report("HEADER_TEXT_REQUIRED", "header.text");
      if (length(text) > 60)
        report("HEADER_TOO_LONG", "header.text", {
          max: 60,
          length: length(text),
        });
      if (placeholders(text).length > 1)
        report("HEADER_TOO_MANY_PARAMS", "header.text");
      if (text.includes("\n")) report("HEADER_NEWLINE", "header.text");
      if (countEmoji(text) > 0) report("HEADER_EMOJI", "header.text");
      if (hasMarkup(text)) report("HEADER_FORMATTING", "header.text");
    } else if ("url" in header && !isHttpUrl(header.url)) {
      report("HEADER_MEDIA_URL_INVALID", "header.url");
    }
  }

  if (body.text.trim() === "") {
    report("BODY_REQUIRED", "body.text");
  } else {
    const limit = limitedTimeOffer ? 600 : 1024;
    if (length(body.text) > limit)
      report("BODY_TOO_LONG", "body.text", {
        max: limit,
        length: length(body.text),
      });
    if (/\n{3,}/.test(body.text)) report("BODY_MULTIPLE_NEWLINES", "body.text");
    const emoji = countEmoji(body.text);
    const emojiLimit = EMOJI_LIMIT[template.category];
    if (emoji > emojiLimit)
      report("BODY_EMOJI_LIMIT", "body.text", {
        category: template.category,
        max: emojiLimit,
        count: emoji,
      });
    validateParams(body.text, "body.text", ctx);
  }

  if (footer) {
    if (limitedTimeOffer)
      report("COMPONENT_NOT_ALLOWED", "footer", {
        reason: "limitedTimeOfferFooter",
      });
    if (length(footer.text) > 60)
      report("FOOTER_TOO_LONG", "footer.text", {
        max: 60,
        length: length(footer.text),
      });
    if (placeholders(footer.text).length > 0)
      report("FOOTER_PARAMETER", "footer.text");
    if (footer.text.includes("\n")) report("FOOTER_NEWLINE", "footer.text");
    if (countEmoji(footer.text) > 0) report("FOOTER_EMOJI", "footer.text");
  } else if (
    template.category === "MARKETING" &&
    !limitedTimeOffer &&
    !carousel
  ) {
    report("FOOTER_OPT_OUT_MISSING", "footer");
  }

  if (buttons) validateButtons(buttons, template, "buttons", ctx);

  if (limitedTimeOffer) {
    if (template.category !== "MARKETING")
      report("CATEGORY_MISMATCH", "category", { reason: "limitedTimeOffer" });
    const text = limitedTimeOffer.text;
    const limit = ctx.options.limitedTimeOfferTextLimit;
    if (text.trim() === "")
      report("LTO_TEXT_REQUIRED", "limitedTimeOffer.text");
    else if (length(text) > limit)
      report("LTO_TEXT_TOO_LONG", "limitedTimeOffer.text", { max: limit });
    if (header && header.type !== "IMAGE" && header.type !== "VIDEO")
      report("COMPONENT_NOT_ALLOWED", "header", {
        reason: "limitedTimeOfferHeader",
      });
    if (!buttons?.some((b) => b.type === "URL"))
      report("LTO_URL_BUTTON_REQUIRED", "buttons");
  }

  if (carousel) validateCarousel(carousel.cards, template, ctx);

  if (
    template.callPermissionRequest &&
    (buttons?.length || carousel || limitedTimeOffer)
  ) {
    report("CALL_PERMISSION_NOT_COMBINABLE", "callPermissionRequest");
  }

  const orderButtons =
    buttons?.filter((b) => b.type === "ORDER_DETAILS").length ?? 0;
  if ((template.displayFormat === "ORDER_DETAILS") !== (orderButtons === 1)) {
    report("ORDER_DETAILS_MISMATCH", "displayFormat");
  }
  buttons?.forEach((b, index) => {
    if (b.type === "ORDER_DETAILS" && b.text !== "Copy Pix code")
      report("BUTTON_ORDER_DETAILS_TEXT", `buttons.${index}.text`, {
        text: "Copy Pix code",
      });
  });
}

function validateParams(text: string, path: string, { report }: Context) {
  const params = placeholders(text).length;
  const words = countWords(text);
  if (params > 0 && words > 0 && params / words > 0.33333333) {
    report("PARAM_RATIO_TOO_HIGH", path, { count: params, words });
  }
  if (hasAdjacentPlaceholders(text)) report("PARAM_ADJACENT", path);
  if (startsOrEndsWithPlaceholder(text)) report("PARAM_AT_EDGE", path);
}

function validateCarousel(
  cards: CarouselCard[],
  template: StandardTemplate,
  ctx: Context,
) {
  const { report, options } = ctx;
  if (template.category !== "MARKETING")
    report("CATEGORY_MISMATCH", "category", { reason: "carousel" });
  if (cards.length < 2 || cards.length > 10)
    report("CAROUSEL_CARDS_COUNT", "carousel.cards", {
      min: 2,
      max: 10,
      count: cards.length,
    });
  for (const field of ["header", "footer", "buttons"] as const) {
    if (template[field])
      report("COMPONENT_NOT_ALLOWED", field, { reason: "carousel", field });
  }

  const shape = (card: CarouselCard) =>
    [
      card.header.type,
      Boolean(card.body),
      (card.buttons ?? []).map((b) => b.type).join(","),
    ].join("|");
  const first = cards[0] ? shape(cards[0]) : "";

  cards.forEach((card, index) => {
    const at = `carousel.cards.${index}`;
    if (index > 0 && shape(card) !== first)
      report("CAROUSEL_CARDS_MISMATCH", at);
    if ("url" in card.header && !isHttpUrl(card.header.url))
      report("CAROUSEL_CARD_MEDIA_URL_INVALID", `${at}.header.url`);
    const text = card.body?.text ?? "";
    if (text.trim() === "")
      report("CAROUSEL_CARD_BODY_REQUIRED", `${at}.body.text`);
    if (length(text) > options.carouselCardBodyLimit)
      report("CAROUSEL_CARD_BODY_TOO_LONG", `${at}.body.text`, {
        max: options.carouselCardBodyLimit,
      });
    if ((text.match(/\n/g)?.length ?? 0) > 2)
      report("CAROUSEL_CARD_BODY_NEWLINES", `${at}.body.text`, { max: 2 });
    const buttons = card.buttons ?? [];
    if (buttons.length === 0)
      report("CAROUSEL_CARD_BUTTONS_REQUIRED", `${at}.buttons`);
    if (buttons.length > 2)
      report("CAROUSEL_CARD_BUTTONS_TOO_MANY", `${at}.buttons`, { max: 2 });
    validateButtons(buttons, template, `${at}.buttons`, ctx, true);
  });
}

function isHttpUrl(value: string) {
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
