export function cardBrand(number) {
  if (/^4/.test(number)) return 'visa'
  const prefix = Number(number.slice(0, 4))
  if (/^5[1-5]/.test(number) || number.length >= 4 && prefix >= 2221 && prefix <= 2720) return 'mastercard'
  return ''
}
export function validateCard(number, expiry, cvv, now = new Date()) {
  const brand = cardBrand(number)
  if (!brand) return { error: 'Enter a supported Visa or Mastercard number.' }
  if (!(brand === 'visa' ? /^(?:\d{13}|\d{16}|\d{19})$/ : /^\d{16}$/).test(number)) return { error: 'Check the length of your card number.' }
  let sum = 0
  for (let i = number.length - 1, double = false; i >= 0; i--, double = !double) {
    let digit = Number(number[i])
    if (double) { digit *= 2; if (digit > 9) digit -= 9 }
    sum += digit
  }
  if (sum % 10) return { error: 'Check your card number for a mistyped digit.' }
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return { error: 'Enter the expiry date as MM/YY.' }
  if (new Date(2000 + Number(expiry.slice(3)), Number(expiry.slice(0, 2)), 1) <= now) return { error: 'This card has expired.' }
  if (!/^\d{3}$/.test(cvv)) return { error: 'Enter the three-digit CVV from your card.' }
  return { brand, last4: number.slice(-4) }
}
