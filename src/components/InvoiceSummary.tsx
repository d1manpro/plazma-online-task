import { CircleCheck, CircleMinus, Clock3, Download, FileText } from 'lucide-react'
import { invoiceDownloadUrl } from '../domain/order'
import type { PaymentStatus, Scenario } from '../domain/order'
import type { OrderSummary } from '../domain/totals'
import { formatMoney } from '../utils/format'

const paymentLabels = {
  'not-due': { label: 'После подбора товаров', icon: CircleMinus },
  unpaid: { label: 'Ожидает оплаты', icon: Clock3 },
  paid: { label: 'Оплачено', icon: CircleCheck },
} satisfies Record<PaymentStatus, { label: string; icon: typeof Clock3 }>

export function InvoiceSummary({ summary, scenario }: { summary: OrderSummary; scenario: Scenario }) {
  const { amountKopecks, pending } = summary
  const { stage, invoice, paymentStatus } = scenario
  const { label, icon: PaymentIcon } = paymentLabels[paymentStatus]
  const downloadUrl = invoiceDownloadUrl(stage, invoice)
  const heading = amountKopecks === null ? 'Стоимость' : pending > 0 ? 'Предварительная стоимость' : 'Итоговая стоимость'

  return (
    <section className="panel finance-panel" aria-labelledby="finance-heading">
      <div>
        <h2 id="finance-heading">{heading}</h2>
        <p className={amountKopecks === null ? 'cost-value no-cost' : 'cost-value'}>
          {amountKopecks === null ? 'Пока неизвестна' : formatMoney(amountKopecks)}
        </p>
      </div>
      <div className="invoice-block">
        <div className="payment-row">
          <span>{paymentStatus === 'unpaid' ? 'Оплатите счёт' : 'Оплата'}</span>
          <span key={paymentStatus} className={'payment-status stage-update ' + paymentStatus}>
            <PaymentIcon size={14} aria-hidden="true" /> {label}
          </span>
        </div>
        <div className="invoice-action">
          {downloadUrl ? (
            <a className="download-button" href={downloadUrl} download>
              <Download size={18} aria-hidden="true" /> Скачать счёт
            </a>
          ) : (
            <p className="invoice-document">
              <FileText size={18} aria-hidden="true" />
              {invoice.state === 'issued' ? `Счёт № ${invoice.number}` : 'Счёт не выставлен'}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
