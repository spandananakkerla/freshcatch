// Password rules (D-091), following current guidance (NIST 800-63B): length matters most, no forced symbol or
// capital-letter rules, and the easy-to-guess are refused. Used by the sign-up page and the server alike.

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 64; // bcrypt only reads the first 72 bytes, so longer input would be silently cut

// Very common passwords and the words they are built from. A password is refused when this word, plus only
// digits or symbols, is all there is ("Password1234!" is still "password").
const COMMON_WORDS = [
  "password", "passw0rd", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbn", "zxcvbnm", "welcome", "admin", "administrator",
  "letmein", "iloveyou", "monkey", "dragon", "football", "baseball", "cricket", "sunshine", "princess", "master", "shadow",
  "superman", "batman", "abc", "abcd", "abcdef", "abcdefg", "abcdefgh", "changeme", "secret", "login", "india", "bharat",
  "hyderabad", "bengaluru", "bangalore", "mumbai", "delhi", "chennai", "kolkata", "pune", "freshcatch", "fresh", "fish",
  "chicken", "mutton", "test", "testing", "guest", "user", "hello", "default", "trustno", "whatever", "ganesh", "krishna",
];
const COMMON = new Set(COMMON_WORDS);

function normalise(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** The password with digits and symbols trimmed off both ends: "123Password!!" -> "password". */
function core(pw: string) {
  return pw.toLowerCase().replace(/^[^a-z]+/, "").replace(/[^a-z]+$/, "").replace(/[^a-z]/g, "");
}

/** Share of the password made of one repeated character or a straight run like 1234, abcd, 9876. */
function patternShare(pw: string): number {
  if (pw.length === 0) return 0;
  let covered = 0;
  let i = 0;
  while (i < pw.length) {
    let j = i + 1;
    const step = j < pw.length ? pw.charCodeAt(j) - pw.charCodeAt(i) : 0;
    if (Math.abs(step) <= 1) {
      while (j + 1 < pw.length && pw.charCodeAt(j + 1) - pw.charCodeAt(j) === step) j++;
      const run = j - i + 1;
      if (run >= 4) covered += run;
      i = Math.max(j + 1, i + 1);
    } else {
      i++;
    }
  }
  return covered / pw.length;
}

/** The first reason this password cannot be used, in plain words, or null when it is acceptable. */
export function passwordProblem(password: string, who: { name?: string; email?: string } = {}): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters. A few random words joined together work well.`;
  if (password.length > PASSWORD_MAX || new TextEncoder().encode(password).length > 72) return `Use ${PASSWORD_MAX} characters or fewer.`;
  const flat = normalise(password);
  const c = core(password);
  if (COMMON.has(flat) || COMMON.has(c)) return "That password is too easy to guess. Choose something less common.";
  if (/^(\d)\1*$/.test(flat) || patternShare(password.toLowerCase()) >= 0.7) return "Avoid repeated characters or simple runs like 1234567890 or abcdefgh.";
  const parts = [...(who.email ? [who.email.split("@")[0]] : []), ...(who.name ? who.name.split(/\s+/) : [])].map(normalise).filter((x) => x.length >= 4);
  if (parts.some((x) => flat.includes(x))) return "Your password should not contain your name or email.";
  return null;
}

export type Strength = "Okay" | "Good" | "Strong";

/** A friendly hint only; never blocks. Length counts most. */
export function passwordStrength(password: string): Strength {
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  const points = (password.length >= 12 ? 1 : 0) + (password.length >= 16 ? 1 : 0) + (classes >= 3 ? 1 : 0);
  return points >= 2 ? "Strong" : points === 1 ? "Good" : "Okay";
}
