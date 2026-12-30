// Where an emailed link may take a reader inside the phone app once it has signed them in (?callbackUrl=,
// e.g. the invite they signed up from). Anyone can write a link, so only the places an invite or a shared
// page leads to get through, and only as a path; anything else is dropped and the app opens on the library.
const IN_APP = /^\/(?:(?:circles|clubs)\/(?:join\/)?[\w-]+|lists\/[\w-]+|u\/[\w.-]+)(?:\?[\w=&%.-]*)?$/;

export function inAppPath(raw: unknown): string | null {
  return typeof raw === "string" && IN_APP.test(raw) ? raw : null;
}

// The path in a link that opened the app: https://<site>/circles/join/x, or bookmark://circles/join/x, where the
// first part of the path sits where a web address has its host.
export function pathOfLink(url: string): string | null {
  const parts = /^([a-z][a-z\d+.-]*):\/\/([^/?#]*)([^#]*)/i.exec(url);
  if (!parts) return null;
  const [, scheme, host, rest] = parts;
  return /^https?$/i.test(scheme) ? rest || "/" : `/${host}${rest}`;
}

// An invite to a reading circle or a club, from a path inAppPath let through.
export function inviteIn(path: string | null): { kind: "circle" | "club"; code: string } | null {
  const parts = /^\/(circles|clubs)\/join\/([\w-]+)/.exec(path ?? "");
  return parts ? { kind: parts[1] === "clubs" ? "club" : "circle", code: parts[2] } : null;
}
