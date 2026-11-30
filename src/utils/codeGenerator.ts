import { customAlphabet } from "nanoid";

// Excludes visually ambiguous characters (0/O, 1/l/I) since short codes get
// read and retyped by humans, not just clicked.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz";
const generate = customAlphabet(ALPHABET, 7);

export function generateCode(): string {
  return generate();
}

const CUSTOM_CODE_PATTERN = /^[a-zA-Z0-9_-]{3,32}$/;

export function isValidCustomCode(code: string): boolean {
  return CUSTOM_CODE_PATTERN.test(code);
}
