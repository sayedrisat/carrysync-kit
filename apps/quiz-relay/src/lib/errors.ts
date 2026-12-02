import { describeError } from "@carrysync/domain";

/** Safe, friendly text for any SDK, domain or camera error. */
export function errorText(error: unknown): string {
  return describeError(error).message;
}

/** Explains which part of the quiz form needs attention. */
export function publishErrorText(error: unknown): string {
  const { code, message, details } = describeError(error);

  if (code === "EVENT_TOO_LARGE") {
    return `This quiz is too long for one QR code (${details?.bytes} of ${details?.limit} bytes). Shorten the questions or options.`;
  }

  if (code !== "INVALID_INPUT" || !details?.field) return message;
  if (details.field === "title") return "Enter a quiz title (up to 80 characters).";

  const [, index, part] = details.field.split(".");
  if (index === undefined) return message;

  const question = `Question ${Number(index) + 1}`;
  if (part === "prompt") return `${question}: enter the question text.`;
  if (part === "options") return `${question}: fill in every option and make them all different.`;
  if (part === "correctOptionIndex") return `${question}: choose the correct option.`;
  return message;
}
