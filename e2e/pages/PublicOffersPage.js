import { BasePage } from './BasePage.js';

/** V.01 — lista pública de ofertas (visitante, sem login). */
export class PublicOffersPage extends BasePage {
  constructor(page) {
    super(page);
    this.table = page.locator('table');
    this.bodyRows = page.locator('tbody tr');
  }

  get path() {
    return '/ofertas';
  }

  get columnHeaders() {
    return this.table.locator('thead th');
  }

  /** Linha da oferta pelo nome. */
  offerRow(name) {
    return this.row(name);
  }

  /** Semestres exibidos, na ordem em que aparecem na tabela. */
  async semesters() {
    return this.bodyRows.locator('td:nth-child(2)').allTextContents();
  }
}
