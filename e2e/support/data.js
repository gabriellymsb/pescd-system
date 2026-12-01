// Dados de apoio dos testes: usuários do seed (DataInitializer) e geradores de
// valores únicos, para que os testes possam ser repetidos sem limpar o banco.

export const USERS = {
  admin: { username: 'admin', password: 'admin123', fullName: 'Administrador do Sistema', role: 'ADMIN' },
  secretario: { username: 'secretario', password: '123456', fullName: 'Secretário do Programa', role: 'SECRETARIO' },
  levada: { username: 'alevada', password: '123456', fullName: 'Alexandre Levada', role: 'PROFESSOR' },
  naldi: { username: 'mnaldi', password: '123456', fullName: 'Murilo Naldi', role: 'PROFESSOR' },
  comin: { username: 'ccomin', password: '123456', fullName: 'César Comin', role: 'PROFESSOR' },
  endo: { username: 'aendo', password: '123456', fullName: 'André Endo', role: 'PROFESSOR' },
  lucas: { username: 'lferreira', password: '123456', fullName: 'Lucas Ferreira', role: 'ALUNO' },
};

// Perfil -> página inicial esperada após o login (U.01 RN-3).
export const HOME_BY_ROLE = {
  ADMIN: '/admin/usuarios',
  SECRETARIO: '/secretaria/ofertas',
  ALUNO: '/aluno/ofertas',
  PROFESSOR: '/professor/supervisor',
};

let counter = 0;

/** Sufixo único (tempo + contador + aleatório) para nomes, e-mails e RAs. */
export function uid() {
  counter += 1;
  return `${Date.now().toString(36)}${counter}${Math.random().toString(36).slice(2, 6)}`;
}

/** Datas ISO (yyyy-mm-dd) relativas a hoje. */
export function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** yyyy-mm-dd -> dd/mm/yyyy (formato exibido pelo front-end, com timezone UTC). */
export function brDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Dados de um aluno novo e único. O RA é a senha inicial (S.02 RN-3). */
export function newStudent(prefix = 'Aluno') {
  const id = uid();
  return {
    fullName: `${prefix} ${id}`,
    email: `aluno.${id}@e2e.test`,
    ra: String(Math.floor(100000 + Math.random() * 900000)),
  };
}

/** Conteúdo mínimo de um PDF válido o bastante para o upload (o servidor só confere tipo/tamanho). */
export function pdfFile(name = 'arquivo.pdf', sizeBytes = 0) {
  let content = '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n';
  if (sizeBytes > content.length) content += ' '.repeat(sizeBytes - content.length);
  return { name, mimeType: 'application/pdf', buffer: Buffer.from(content) };
}
