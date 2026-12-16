export function shortAddress(address: string): string {
  return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

export function shortDid(did: string): string {
  const parts = did.split(":");
  const last = parts.pop() ?? "";
  return [...parts, shortAddress(last)].join(":");
}
