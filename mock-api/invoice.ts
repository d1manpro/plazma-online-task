import { createRequire } from 'node:module'
import { buffer } from 'node:stream/consumers'
import PDFDocument from 'pdfkit'
import type { IssuedInvoice, MatchedItem, Order } from '../src/domain/order.ts'
import { lineTotal } from '../src/domain/totals.ts'
import { formatMoney } from '../src/utils/format.ts'

const require = createRequire(import.meta.url)

export async function renderInvoice(order: Order, invoice: IssuedInvoice, items: readonly MatchedItem[]) {
  const title = `Счёт № ${invoice.number}`
  const doc = new PDFDocument({
    size: 'A4',
    margin: 36,
    info: { Title: title, CreationDate: new Date(0) },
  })
  const output = buffer(doc)
  doc.font(require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'))
  doc.fillColor('#131820').fontSize(21).text(title, 36, 36)
  doc.fontSize(11).text(`Заявка № ${order.number}`).moveDown(.75)
  doc.fillColor('#5b3500').text('Учебный документ. Не предназначен для оплаты.').moveDown(.75)
  doc.fillColor('#131820').text(`Плательщик: ${order.payer.name}`)
  doc.text(`ИНН ${order.payer.inn}  ·  КПП ${order.payer.kpp}`).moveDown(1)
  doc.fontSize(9)

  const columns = [
    { x: 36, width: 23 }, { x: 65, width: 245 }, { x: 316, width: 51 },
    { x: 373, width: 81 }, { x: 460, width: 99 },
  ]
  let y = doc.y
  function row(values: string[], header = false) {
    const height = Math.max(...columns.map(({ width }, index) =>
      doc.heightOfString(values[index] ?? '', { width }))) + 14

    if (header) doc.rect(36, y, 523, height).fill('#e8edf2')
    doc.fillColor('#131820')
    columns.forEach(({ x, width }, index) => {
      doc.text(values[index] ?? '', x, y + 7, { width, align: index >= 2 ? 'right' : 'left' })
    })
    y += height
    doc.moveTo(36, y).lineTo(559, y).lineWidth(.5).stroke('#ced5dc')
  }
  row(['№', 'Товар поставщика', 'Кол-во', 'Цена за ед.', 'Сумма'], true)
  for (const item of items) {
    const sum = lineTotal(item)
    if (sum === null) throw new Error('Invoice item has no price')
    row([String(item.id), item.supplierName, `${item.quantity} ${item.unit}`,
      formatMoney(item.unitPriceKopecks), formatMoney(sum)])
  }

  doc.fillColor('#131820').fontSize(14)
    .text(`Итого: ${formatMoney(invoice.amountKopecks)}`, 36, y + 20, { width: 523, align: 'right' })
  doc.end()
  return output
}
