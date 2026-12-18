import type { Code } from "./codes";
import type { Locale, Messages } from "./messages";

export type Severity = "error" | "warning";

export type Issue = {
  code: Code;
  /** Dot path to the field, e.g. `buttons.1.text`. Empty for the whole template. */
  path: string;
  /** In the language of `locale`, or from `messages`. */
  message: string;
  /** The values in the message (limits, counts, names), for building your own text. */
  params: IssueParams;
  severity: Severity;
};

export type IssueParams = Record<string, string | number>;

export type ValidationResult = {
  /** `true` when there are no errors. Warnings do not make a template invalid. */
  valid: boolean;
  issues: Issue[];
};

export type ValidateOptions = {
  /** Rules to skip, e.g. when a provider has exempted your account from one of them. */
  disable?: Code[];
  /** Domains rejected in URL buttons. */
  shortenerDomains?: string[];
  /** Maximum characters for the limited-time offer text. */
  limitedTimeOfferTextLimit?: number;
  /** Maximum characters for a carousel card body. */
  carouselCardBodyLimit?: number;
  /** Language of the messages: `en` (default), `pt_BR` or `es`. */
  locale?: Locale;
  /** Messages to replace, by code. Each gets the issue's `params`. */
  messages?: Partial<Messages>;
};

export type Report = (code: Code, path: string, params?: IssueParams) => void;

export type Context = {
  report: Report;
  options: Required<Omit<ValidateOptions, "disable" | "locale" | "messages">>;
};
