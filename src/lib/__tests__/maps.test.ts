import { mapsUrl } from '../maps';

describe('mapsUrl', () => {
  it('encodes the address for each platform', () => {
    expect(mapsUrl('400 Riverside Dr, Philadelphia', 'ios')).toBe(
      'http://maps.apple.com/?q=400%20Riverside%20Dr%2C%20Philadelphia',
    );
    expect(mapsUrl('A & B St', 'android')).toBe(
      'https://www.google.com/maps/search/?api=1&query=A%20%26%20B%20St',
    );
  });
});
