export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** Last 10 digits, so +91 and a bare mobile number compare as the same person. */
export function phoneKey(value: string): string {
  const digits = digitsOnly(value);
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function isMobileNumber(value: string): boolean {
  return phoneKey(value).length === 10 && digitsOnly(value).length <= 12;
}

export function formatPhone(value: string): string {
  const key = phoneKey(value);
  if (key.length !== 10) return value;
  return `+91 ${key.slice(0, 5)} ${key.slice(5)}`;
}
