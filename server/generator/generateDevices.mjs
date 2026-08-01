function replaceIndexPlaceholders(value, index) {
  if (typeof value === "string") return value.replaceAll("{{n}}", String(index));
  if (Array.isArray(value)) return value.map((v) => replaceIndexPlaceholders(v, index));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = replaceIndexPlaceholders(v, index);
    return out;
  }
  return value;
}

// Mode 1: single-template replicate — same credentials repeated `count` times
// (with {{n}} placeholder substitution), useful for pure throughput stress tests.
// Mode 2: credential-list — an array of already-distinct device credential objects,
// the realistic path for simulating many real devices.
export function generateDevices({ template, credentials, count, labelPrefix = "gen" }) {
  if (credentials && credentials.length) {
    return credentials.map((cred, i) => ({
      ...cred,
      label: cred.label || `${labelPrefix}-${i + 1}`,
      tags: cred.tags && cred.tags.length ? cred.tags : ["generated"],
    }));
  }

  if (Array.isArray(template)) {
    return template.map((cred, i) => ({
      ...cred,
      label: cred.label || `${labelPrefix}-${i + 1}`,
      tags: cred.tags && cred.tags.length ? cred.tags : ["generated"],
    }));
  }

  if (!template || !count) {
    throw new Error("provide either `credentials` (array), or `template` + `count`");
  }

  const out = [];
  for (let i = 1; i <= count; i++) {
    const replaced = replaceIndexPlaceholders(template, i);
    out.push({
      ...replaced,
      label: replaced.label ? `${replaced.label}-${i}` : `${labelPrefix}-${i}`,
      tags: replaced.tags && replaced.tags.length ? replaced.tags : ["generated"],
    });
  }
  return out;
}
