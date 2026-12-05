export function inspectEvidence(contract, raw) {
  let evidence;
  try { evidence = JSON.parse(raw); } catch { return null; }
  if (!evidence || typeof evidence !== 'object' || Array.isArray(evidence)) return null;
  return contract.checks.map(({path,expected}) => ({
    field:path.join('.'),
    passed:path.reduce((value, key) => value != null && typeof value === 'object' && Object.hasOwn(value,key) ? value[key] : undefined, evidence) === expected,
  }));
}
