import { formatDate, formatINR } from './format';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const R = 'text-align:right;white-space:nowrap';

/**
 * Builds the printable body for a quotation or invoice. One source feeds the on screen
 * preview and the print window, so both always agree. `doc` must come from summariseInvoice
 * or summariseQuotation so totals are present.
 */
export function buildBillingHtml({ kind, doc, client, org, billing }) {
  const isInvoice = kind === 'invoice';
  const t = doc.totals;
  const intra = doc.taxMode === 'intra';
  const rows = t.lines
    .map(
      (l, i) =>
        `<tr><td>${i + 1}</td><td>${esc(l.description)}</td><td>${esc(l.sac)}</td><td style="${R}">${esc(l.qty)}</td><td style="${R}">${formatINR(l.rate)}</td><td style="${R}">${l.discountPct ? `${l.discountPct}%` : ''}</td><td style="${R}">${formatINR(l.taxable)}</td><td style="${R}">${l.gstRate}%</td><td style="${R}">${formatINR(l.total)}</td></tr>`
    )
    .join('');

  const totalRows = [
    ['Subtotal', formatINR(t.subtotal)],
    t.discountTotal ? ['Discount', `- ${formatINR(t.discountTotal)}`] : null,
    ['Taxable value', formatINR(t.taxable)],
    ...(intra ? [['CGST', formatINR(t.cgst)], ['SGST', formatINR(t.sgst)]] : [['IGST', formatINR(t.igst)]]),
    t.roundOff ? ['Round off', formatINR(t.roundOff)] : null,
    [`<strong>Total</strong>`, `<strong>${formatINR(t.total)}</strong>`],
    isInvoice && doc.paid ? ['Paid', formatINR(doc.paid)] : null,
    isInvoice && doc.paid ? [`<strong>Balance due</strong>`, `<strong>${formatINR(doc.outstanding)}</strong>`] : null,
  ]
    .filter(Boolean)
    .map(([a, b]) => `<tr><td>${a}</td><td style="${R}">${b}</td></tr>`)
    .join('');

  const billTo = [client?.address, [client?.city, client?.state, client?.pincode].filter(Boolean).join(', ')].filter(Boolean).map(esc).join('<br/>');

  return [
    `<h1>${isInvoice ? 'Tax invoice' : 'Quotation'}</h1>`,
    `<p style="text-align:center"><strong>${esc(org?.name)}</strong><br/>${esc(org?.address)}<br/>GSTIN ${esc(org?.gstin)}${org?.phone ? `, Phone ${esc(org.phone)}` : ''}</p>`,
    `<table><tbody>`,
    `<tr><td><strong>${isInvoice ? 'Invoice number' : 'Quotation number'}</strong><br/>${esc(doc.number)}</td>`,
    `<td><strong>${isInvoice ? 'Invoice date' : 'Quotation date'}</strong><br/>${formatDate(isInvoice ? doc.invoiceDate : doc.date)}</td>`,
    `<td><strong>${isInvoice ? 'Due date' : 'Valid until'}</strong><br/>${formatDate(isInvoice ? doc.dueDate : doc.expiryDate)}</td></tr>`,
    `</tbody></table>`,
    `<p></p>`,
    `<p><strong>Bill to</strong><br/>${esc(client?.name)}<br/>${billTo}${client?.gstin ? `<br/>GSTIN ${esc(client.gstin)}` : ''}${client?.pan ? `<br/>PAN ${esc(client.pan)}` : ''}</p>`,
    `<table><thead><tr><th>#</th><th>Description</th><th>SAC</th><th>Qty</th><th>Rate</th><th>Disc.</th><th>Taxable</th><th>GST</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>`,
    `<p></p>`,
    `<table style="width:55%;margin-left:auto"><tbody>${totalRows}</tbody></table>`,
    doc.notes ? `<p><strong>Notes</strong><br/>${esc(doc.notes)}</p>` : '',
    !isInvoice && doc.terms ? `<p><strong>Terms</strong><br/>${esc(doc.terms)}</p>` : '',
    isInvoice && doc.paymentTerms ? `<p><strong>Payment terms</strong><br/>${esc(doc.paymentTerms)}</p>` : '',
    isInvoice && billing?.bankName
      ? `<p><strong>Bank details</strong><br/>${esc(billing.accountName)}<br/>${esc(billing.bankName)}, Account ${esc(billing.accountNumber)}, IFSC ${esc(billing.ifsc)}</p>`
      : '',
    billing?.invoiceFooter ? `<p style="text-align:center;font-size:0.85em;color:#6b7280">${esc(billing.invoiceFooter)}</p>` : '',
  ].join('');
}
