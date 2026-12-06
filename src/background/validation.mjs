export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isSafeMapKey(key) {
  return key !== '__proto__' && key !== 'constructor' && key !== 'prototype';
}
