import { createRequire } from 'node:module';

const fields = createRequire(import.meta.url)('./application.json');

export const emailField = 'flds9SgoTUNosU3Ll';
export const ageField = 'fldeJOgrgg18B6Nur';
export const ageConsentField = 'fldxLZJAPS5QFTax2';
export const photoField = 'fldp6DmVnOwpkpzVq';

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function validEmail(value) {
  if (typeof value !== 'string' || value.length > 254) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || !/^[a-zA-Z0-9!#$%&'*+\/=?^_`{|}~.-]+$/.test(local) ||
      local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every(label =>
    /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label)
  ) && /[a-zA-Z]/.test(labels[labels.length - 1]);
}

export function validateApplication(input, verifiedEmail) {
  const age = Number(input?.[ageField]);
  if (!Number.isInteger(age) || age < 16 || age > 24) {
    return { error: 'Enter an age from 16 to 24.' };
  }
  if (!validEmail(verifiedEmail)) {
    return { error: 'Verify your email address before submitting.' };
  }

  const values = { [emailField]: verifiedEmail, [ageField]: age };
  for (const field of fields) {
    if ([emailField, ageField, photoField].includes(field.id) || (field.minor && age >= 18)) continue;
    const raw = input[field.id];
    const value = typeof raw === 'string' ? raw.trim() : raw;
    let valid;
    switch (field.type) {
      case 'checkbox':
        valid = value === true;
        break;
      case 'multipleSelects':
        valid = Array.isArray(value) && value.length > 0 &&
          new Set(value).size === value.length && value.every(choice => field.choices.includes(choice));
        break;
      case 'singleSelect':
        valid = field.id === ageConsentField
          ? value === field.choices[Math.min(age - 16, 2)]
          : field.choices.includes(value);
        break;
      case 'email':
        valid = typeof value === 'string' && validEmail(value);
        break;
      default:
        valid = typeof value === 'string' && value.length > 0 && value.length <= 5000;
    }
    if (!valid) return { error: `Complete “${field.label}” before submitting.` };
    values[field.id] = value;
  }
  return { values };
}
