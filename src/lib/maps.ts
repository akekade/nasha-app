/** Opens Apple Maps on iOS and Google Maps elsewhere (works in browsers and Android). */
export function mapsUrl(address: string, os: string): string {
  const q = encodeURIComponent(address);
  return os === 'ios'
    ? `http://maps.apple.com/?q=${q}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;
}
