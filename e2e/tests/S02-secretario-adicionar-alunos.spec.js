import { test, expect } from '../support/fixtures.js';
import { ApiSession } from '../support/api.js';
import { USERS, newStudent } from '../support/data.js';
import { SecretaryOfferDetailsPage } from '../pages/SecretaryPages.js';

test.describe('S.02 — Secretário adiciona alunos a uma oferta', () => {
  test.beforeEach(async ({ loginAs }) => {
    await loginAs(USERS.secretario);
  });

  test('cadastra um aluno novo e o inscreve na oferta (RN-1, RN-2)', async ({ page, scenario }) => {
    const s = await scenario();
    const aluno = newStudent();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.addStudent(aluno);

    await details.expectSuccess('Aluno adicionado à oferta.');
    await expect(details.studentRow(aluno.email)).toContainText(aluno.fullName);
    await expect(details.studentRow(aluno.email)).toContainText('Não enviado');
    await expect(details.studentsTitle).toContainText('(1)');
  });

  test('o aluno cadastrado acessa o sistema com o e-mail como usuário e o RA como senha (RN-3 do CSV)', async ({ page, scenario }) => {
    const s = await scenario();
    const aluno = newStudent();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();
    await details.addStudent(aluno);
    await details.expectSuccess('Aluno adicionado à oferta.');

    const api = await ApiSession.login({ username: aluno.email, password: aluno.ra });
    const ofertas = await api.get('/api/aluno/ofertas');
    await api.dispose();
    expect(ofertas.map((o) => o.offer.name)).toContain(s.offer.name);
  });

  test('um aluno já existente no BD pode ser adicionado a outra oferta (RN-2)', async ({ page, scenario }) => {
    const s = await scenario();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.addStudent({
      fullName: USERS.lucas.fullName,
      email: 'lucas.ferreira@estudante.ufscar.br',
      ra: '123456',
    });

    await details.expectSuccess('Aluno adicionado à oferta.');
    await expect(details.studentRow('lucas.ferreira@estudante.ufscar.br')).toBeVisible();
  });

  test('não inscreve o mesmo aluno duas vezes na oferta', async ({ page, scenario }) => {
    const s = await scenario();
    const aluno = await s.enrollStudent();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.addStudent({ fullName: aluno.fullName, email: aluno.email, ra: aluno.ra });

    await details.expectError('Este aluno já está inscrito nesta oferta.');
    await expect(details.studentsTitle).toContainText('(1)');
  });

  test('não usa o e-mail de um usuário que não é aluno', async ({ page, scenario }) => {
    const s = await scenario();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.addStudent({ fullName: 'Professor Levada', email: 'alexandre.levada@ufscar.br', ra: '999999' });

    await details.expectError('O e-mail informado pertence a um usuário que não é aluno.');
  });

  test('nome, e-mail e RA são obrigatórios (RN-1)', async ({ page, scenario }) => {
    const s = await scenario();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    for (const label of ['Nome completo', 'E-mail', 'RA']) {
      expect(await details.isRequired(label), `${label} deve ser obrigatório`).toBe(true);
    }
  });

  test('importa alunos por CSV: cadastra os novos e apenas inscreve os já existentes (RN-3)', async ({ page, scenario }) => {
    const s = await scenario();
    const a = newStudent('Csv');
    const b = newStudent('Csv');
    const existente = { ra: '555555', fullName: USERS.lucas.fullName, email: 'lucas.ferreira@estudante.ufscar.br' };
    const csv = [
      'RA,NOME_COMPLETO,EMAIL',
      `${a.ra},${a.fullName},${a.email}`,
      `${b.ra},${b.fullName},${b.email}`,
      `${existente.ra},${existente.fullName},${existente.email}`,
    ].join('\n');
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.importCsv(csv);

    await details.expectSuccess('3 aluno(s) importado(s) do CSV.');
    await expect(details.studentRow(a.email)).toContainText(a.fullName);
    await expect(details.studentRow(b.email)).toContainText(b.fullName);
    await expect(details.studentRow(existente.email)).toBeVisible();
    await expect(details.studentsTitle).toContainText('(3)');

    // Aluno novo: usuário = e-mail, senha = RA.
    const api = await ApiSession.login({ username: a.email, password: a.ra });
    await api.dispose();
  });

  test('reimportar o mesmo CSV não duplica inscrições', async ({ page, scenario }) => {
    const s = await scenario();
    const a = newStudent('Csv');
    const csv = `RA,NOME_COMPLETO,EMAIL\n${a.ra},${a.fullName},${a.email}\n`;
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.importCsv(csv);
    await details.expectSuccess('1 aluno(s) importado(s) do CSV.');
    await details.importCsv(csv);

    await details.expectSuccess('0 aluno(s) importado(s) do CSV.');
    await expect(details.studentsTitle).toContainText('(1)');
  });

  test('rejeita CSV com linha inválida', async ({ page, scenario }) => {
    const s = await scenario();
    const details = new SecretaryOfferDetailsPage(page, s.offer.id);
    await details.goto();

    await details.importCsv('RA,NOME_COMPLETO,EMAIL\nsomente-uma-coluna\n');

    await details.expectError('Linha 2 inválida: esperado RA,NOME_COMPLETO,EMAIL.');
    await expect(details.emptyStudents).toBeVisible();
  });
});
