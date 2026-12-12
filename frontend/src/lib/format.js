const rubFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

export const formatRub = (amount) => `${rubFormat.format(Number(amount))} ₽`;

const pluralRules = new Intl.PluralRules('ru-RU');

/** plural(5, ['год', 'года', 'лет']) -> 'лет' */
export function plural(count, [one, few, many]) {
  const form = pluralRules.select(count);
  return form === 'one' ? one : form === 'few' ? few : many;
}

export const formatYears = (count) => `${count} ${plural(count, ['год', 'года', 'лет'])}`;

export function initials(name) {
  return String(name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
