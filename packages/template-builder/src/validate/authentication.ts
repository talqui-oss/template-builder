import type { AuthenticationTemplate } from "../schema/types";
import type { Context } from "./types";
import { length } from "./text";

const ANDROID_PACKAGE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const SIGNATURE_HASH = /^[a-zA-Z0-9/+=]{11}$/;
const URL_LIKE = /(https?:\/\/|www\.)\S+|\b[\w-]+\.[a-z]{2,6}\b/i;

export function validateAuthentication(
  template: AuthenticationTemplate,
  { report }: Context,
) {
  const minutes = template.footer?.codeExpirationMinutes;
  if (
    minutes !== undefined &&
    (!Number.isInteger(minutes) || minutes < 1 || minutes > 90)
  ) {
    report("OTP_CODE_EXPIRATION_RANGE", "footer.codeExpirationMinutes");
  }

  const { button } = template;
  for (const field of ["text", "autofillText"] as const) {
    const text = button[field];
    if (text === undefined) continue;
    if (length(text) > 25)
      report("OTP_BUTTON_TEXT_TOO_LONG", `button.${field}`, { max: 25 });
    if (URL_LIKE.test(text)) report("OTP_BUTTON_TEXT_URL", `button.${field}`);
  }

  if (button.otpType === "COPY_CODE") return;

  const apps = button.supportedApps ?? [];
  if (apps.length === 0)
    report("OTP_SUPPORTED_APPS_REQUIRED", "button.supportedApps", {
      otpType: button.otpType,
    });
  if (apps.length > 5)
    report("OTP_SUPPORTED_APPS_TOO_MANY", "button.supportedApps", { max: 5 });

  const seen = new Set<string>();
  apps.forEach((app, index) => {
    const at = `button.supportedApps.${index}`;
    if (
      !ANDROID_PACKAGE.test(app.packageName) ||
      app.packageName.length > 224
    ) {
      report("OTP_PACKAGE_NAME_INVALID", `${at}.packageName`);
    }
    if (!SIGNATURE_HASH.test(app.signatureHash)) {
      report("OTP_SIGNATURE_HASH_INVALID", `${at}.signatureHash`);
    }
    const key = `${app.packageName}:${app.signatureHash}`;
    if (seen.has(key)) report("OTP_SUPPORTED_APP_DUPLICATED", at);
    seen.add(key);
  });

  if (button.otpType === "ZERO_TAP" && button.zeroTapTermsAccepted !== true) {
    report("OTP_ZERO_TAP_TERMS_NOT_ACCEPTED", "button.zeroTapTermsAccepted");
  }
}
