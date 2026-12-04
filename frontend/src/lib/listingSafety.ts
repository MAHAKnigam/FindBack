export function getListingSafetyWarnings(title: string, description: string) {
  const text = `${title} ${description}`.toLowerCase();
  const warnings: string[] = [];
  if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(`${title} ${description}`)) {
    warnings.push("An email address appears in the listing. Keep personal contact details private.");
  }
  if (/(https?:\/\/|www\.)\S+/i.test(`${title} ${description}`)) {
    warnings.push("A web link appears in the listing. Avoid suspicious links.");
  }
  if (/(?:\+?\d[\s().-]*){10,}/.test(`${title} ${description}`)) {
    warnings.push("A phone number may be included. Do not publish personal phone numbers.");
  }
  if (/\b(otp|one[- ]time password|password|bank account|account number|cvv|upi pin|verification code)\b/i.test(text)) {
    warnings.push("The text mentions sensitive credentials or financial details. Never share OTPs, passwords, PINs or bank details.");
  }
  if (/\b(pay (?:a )?(?:fee|deposit|advance)|send money|processing fee|release fee|claim fee|payment first)\b/i.test(text)) {
    warnings.push("The listing may request money. FindBack should never require an advance payment to return an item.");
  }
  return warnings;
}
