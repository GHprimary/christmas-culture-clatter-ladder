function firstHeader(value: string | null | undefined): string {
  return value?.split(",")[0]?.trim() ?? "";
}

/** Public origin for QR codes and join links, including a tunnel in front of this process. */
export function publicOrigin(input: {
  host?: string | null;
  proto?: string | null;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
}): string {
  const host = firstHeader(input.forwardedHost) || firstHeader(input.host) || "localhost";
  const proto = firstHeader(input.forwardedProto) || firstHeader(input.proto) || "http";
  return `${proto}://${host}`;
}
