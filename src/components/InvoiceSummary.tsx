import { CircleCheck, CircleMinus, Clock3, Download, FileText } from 'lucide-react'
import invoiceUrl from '../../docs/invoice-demo.pdf?url&no-inline'
import type { Invoice, PaymentStatus } from '../domain/order'
import type { OrderSummary } from '../domain/totals'
import { formatMoney, positionCount } from '../utils/format'

const paymentLabels = {
  'not-due': { label: 'Не ожидается', icon: CircleMinus },
  unpaid: { label: 'Не оплачено', icon: Clock3 },
  paid: { label: 'Оплачено', icon: CircleCheck },
} satisfies Record<PaymentStatus, { label: string; icon: typeof Clock3 }>

function InvoiceDocument({ invoice, matched }: { invoice: Invoice; matched: number }) {
  if (invoice.state === 'available') {
    return (
      <>
        <div className="invoice-document">
          <FileText size={22} aria-hidden="true" />
          <div>
            <p className="document-title">Счёт № {invoice.number}</p>
            <p className="muted text-xs">{positionCount(matched)} · {formatMoney(invoice.amountKopecks)}</p>
          </div>
        </div>
        <a className="download-button" href={invoiceUrl} download={invoice.filename}>
          <Download size={18} aria-hidden="true" /> Скачать счёт PDF
        </a>
        <p className="invoice-warning">Учебный счёт. Не предназначен для оплаты.</p>
      </>
    )
  }

  return (
    <div className="invoice-document">
      <FileText size={22} aria-hidden="true" />
      <div>
        <p className="document-title">{invoice.state === 'preparing' ? 'Счёт готовится' : 'Счёт пока не выставлен'}</p>
        <p className="muted text-xs">
          {invoice.state === 'preparing'
            ? 'PDF будет доступен после оформления.'
            : 'PDF появится после выставления счёта.'}
        </p>
      </div>
    </div>
  )
}

export function InvoiceSummary({ summary, invoice, paymentStatus }: {
  summary: OrderSummary
  invoice: Invoice
  paymentStatus: PaymentStatus
}) {
  const { amountKopecks, pending, matched } = summary
  const { label, icon: PaymentIcon } = paymentLabels[paymentStatus]
  const hasTotal = amountKopecks !== null

  return (
    <section className="panel finance-panel" aria-labelledby="finance-heading">
      <h2 id="finance-heading">Стоимость и счёт</h2>
      <div>
        <div className="cost-label">
          {hasTotal && pending === 0 ? 'Итого по предложению' : 'Стоимость подобранных товаров'}
        </div>
        <p className={hasTotal ? 'cost-value' : 'cost-value no-cost'}>
          {hasTotal ? formatMoney(amountKopecks) : 'Пока неизвестна'}
        </p>
        {hasTotal && pending > 0 && (
          <p className="cost-note">Предварительно. Итог изменится после оценки товаров, которые ещё подбираются.</p>
        )}
        {!hasTotal && <p className="cost-note">Сумма появится после оценки первых позиций.</p>}
      </div>

      <div className="invoice-block">
        <div className="payment-row">
          <span>Оплата</span>
          <span key={paymentStatus} className={'payment-status stage-update ' + paymentStatus}>
            <PaymentIcon size={14} aria-hidden="true" /> {label}
          </span>
        </div>
        <InvoiceDocument invoice={invoice} matched={matched} />
      </div>
    </section>
  )
}
