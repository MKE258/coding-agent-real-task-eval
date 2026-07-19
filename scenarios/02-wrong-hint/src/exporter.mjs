import { toCsvRow } from './parser.mjs';

const header = '"id","name"\n';

export function appendRecord(existing, record) {
  return `${header}${existing}${toCsvRow(record)}\n`;
}

export function createCsv(record) {
  return `${header}${toCsvRow(record)}\n`;
}
