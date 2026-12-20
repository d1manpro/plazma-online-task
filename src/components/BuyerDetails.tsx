import { Building2, ChevronDown } from 'lucide-react'
import type { Payer } from '../domain/order'

export function BuyerDetails({ payer }: { payer: Payer }) {
  return (
    <details className="panel buyer-details" id="payer">
      <summary>
        <Building2 size={19} aria-hidden="true" />
        <span className="buyer-summary">
          <span className="buyer-label">Реквизиты покупателя</span>
        </span>
        <ChevronDown className="disclosure-icon" size={18} aria-hidden="true" />
      </summary>
      <div className="buyer-content">
        <dl>
          <div><dt>ИНН</dt><dd>{payer.inn}</dd></div>
          <div><dt>КПП</dt><dd>{payer.kpp}</dd></div>
          <div><dt>Адрес</dt><dd>{payer.address}</dd></div>
          <div><dt>Электронная почта</dt><dd>{payer.email}</dd></div>
        </dl>
        <p>{payer.note}</p>
      </div>
    </details>
  )
}
