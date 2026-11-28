export function nextIdentifier(prefix: string, records: readonly { name: string }[]) {
  let highest = 0n
  const normalizedPrefix = prefix.toUpperCase()
  for (const record of records) {
    const name = record.name.trim().toUpperCase()
    if (!name.startsWith(normalizedPrefix)) continue
    const suffix = name.slice(prefix.length)
    if (/^[0-9]+$/.test(suffix)) {
      const number = BigInt(suffix)
      if (number > highest) highest = number
    }
  }
  return prefix + (highest + 1n)
}
