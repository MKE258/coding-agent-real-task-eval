export function toCsvRow(record) {
  return [record.id, record.name].map((value) => JSON.stringify(String(value))).join(',');
}
