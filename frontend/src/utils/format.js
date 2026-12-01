// Datas puras chegam da API como "YYYY-MM-DD". Interpretá-las com
// new Date() cria uma data em UTC e, ao formatar em UTC-3, o dia recua.
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatDate(value) {
  if (!value) return '—';

  if (typeof value === 'string') {
    const match = DATE_ONLY.exec(value);
    if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('pt-BR');
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('pt-BR');
}

// Rótulos das notas (espelha o enum GradeOption do back-end).
export const GRADE_OPTIONS = [
  { value: 'A', label: 'A — Excelente' },
  { value: 'B', label: 'B — Bom' },
  { value: 'C', label: 'C — Regular' },
  { value: 'D', label: 'D — Insuficiente' },
  { value: 'E', label: 'E — Reprovado' },
];
