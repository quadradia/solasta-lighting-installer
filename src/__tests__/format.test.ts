import { addDays, formatAddress, formatDay, formatMoney, formatPhone, label, mapsUrl, telUrl, today } from '../core/format'

describe('format', () => {
  it('keeps a work date on its day in any time zone', () => {
    expect(formatDay('2026-12-19T00:00:00')).toBe('Sat, Dec 19')
    expect(today(new Date(2026, 11, 19, 23, 30))).toBe('2026-12-19')
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30')
  })

  it('builds address, maps and phone links', () => {
    const site = { streetAddress: '1 Main St', streetAddress2: null, city: 'Provo', state: 'UT', postalCode: '84606' }
    expect(formatAddress(site)).toBe('1 Main St, Provo, UT 84606')
    expect(mapsUrl(site)).toBe('https://www.google.com/maps/search/?api=1&query=1%20Main%20St%2C%20Provo%2C%20UT%2084606')
    expect(mapsUrl({})).toBeNull()
    expect(telUrl('+1 (801) 555-1234')).toBe('tel:+18015551234')
    expect(formatPhone('+18015551234')).toBe('(801) 555-1234')
  })

  it('formats money and codes', () => {
    expect(formatMoney(1234.5)).toBe('$1,234.50')
    expect(formatMoney(-20)).toBe('-$20.00')
    expect(label('InProgress')).toBe('In progress')
    expect(label('NoShow')).toBe('No show')
    expect(label('Scheduled')).toBe('Scheduled')
  })
})
