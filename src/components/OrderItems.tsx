import { useState } from 'react'
import { Check, Clock3, PackageSearch } from 'lucide-react'
import type { OrderItem } from '../domain/order'
import { lineTotal } from '../domain/totals'
import type { OrderSummary } from '../domain/totals'
import { formatMoney, positionCount } from '../utils/format'

function ItemRow({ item }: { item: OrderItem }) {
  const sum = lineTotal(item)
  const matched = item.status === 'matched'
  return (
    <tr role="row">
      <td className="item-index" role="cell"><span className="mobile-label" aria-hidden="true">Позиция</span> {String(item.id).padStart(2, '0')}</td>
      <th className="item-request" role="rowheader" scope="row">
        <span className="mobile-label" aria-hidden="true">Ваш запрос</span>
        {item.clientName}
      </th>
      <td className="item-proposal" role="cell">
        <span className="mobile-label" aria-hidden="true">Предложение поставщика</span>
        <span className={'item-status ' + item.status}>
          {matched ? <Check size={13} aria-hidden="true" /> : <Clock3 size={13} aria-hidden="true" />}
          {matched ? 'Подобрано' : 'Ожидает подбора'}
        </span>
        <span className="item-name">{matched ? item.supplierName : 'Предложение ещё не сформировано'}</span>
        {matched && item.supplierSku && <span className="item-sku">Арт. {item.supplierSku}</span>}
      </td>
      <td className="item-quantity" role="cell">
        <span className="mobile-label" aria-hidden="true">Количество</span>
        {item.quantity}&nbsp;{item.unit}
      </td>
      <td className="item-price" role="cell">
        <span className="mobile-label" aria-hidden="true">Цена за ед.</span>
        {matched ? formatMoney(item.unitPriceKopecks) : <span className="muted">Неизвестна</span>}
      </td>
      <td className="item-sum" role="cell">
        <span className="mobile-label" aria-hidden="true">Сумма</span>
        {sum !== null ? formatMoney(sum) : <span className="muted">Не входит в итог</span>}
      </td>
      <td className="item-shipping" role="cell">
        <span className="mobile-label" aria-hidden="true">Отгрузка</span>
        {matched && item.shippingEta ? item.shippingEta : 'Не определена'}
      </td>
    </tr>
  )
}

const filters = [
  { id: 'all', label: 'Все' },
  { id: 'matched', label: 'Подобраны' },
  { id: 'pending', label: 'В подборе' },
] as const

export function OrderItems({ items, summary }: { items: readonly OrderItem[]; summary: OrderSummary }) {
  const [filter, setFilter] = useState<typeof filters[number]['id']>('all')
  const visible = filter === 'all' ? items : items.filter((item) => item.status === filter)
  const counts = { all: summary.count, matched: summary.matched, pending: summary.pending }

  return (
    <section className="panel items-panel" aria-labelledby="items-heading" id="items">
      <div className="items-header">
        <div>
          <h2 id="items-heading">Товары в заявке</h2>
          <p className="muted">{positionCount(summary.count)} · подобрано {summary.matched}</p>
        </div>
        <div className="item-filters" role="group" aria-label="Фильтр товарных позиций">
          {filters.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === filter} onClick={() => setFilter(id)}>
              {label} <span>{counts[id]}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" role="status">Показано: {positionCount(visible.length)}.</p>
      {visible.length > 0 ? (
        <table className="items-table" role="table" aria-label="Товарные позиции">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">№</th>
              <th scope="col" role="columnheader">Ваш запрос</th>
              <th scope="col" role="columnheader">Предложение поставщика</th>
              <th scope="col" role="columnheader">Кол-во</th>
              <th scope="col" role="columnheader">Цена за ед.</th>
              <th scope="col" role="columnheader">Сумма</th>
              <th scope="col" role="columnheader">Отгрузка</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {visible.map((item) => <ItemRow key={item.id} item={item} />)}
          </tbody>
        </table>
      ) : (
        <div className="empty-items">
          <PackageSearch size={25} aria-hidden="true" />
          <p>{filter === 'matched' ? 'Подобранных товаров пока нет.' : 'Все позиции уже подобраны.'}</p>
        </div>
      )}

      {summary.amountKopecks !== null && (
        <div className="items-total">
          <span>Итого по {summary.matched} {summary.matched === 1 ? 'позиции' : 'позициям'}</span>
          <strong>{formatMoney(summary.amountKopecks)}</strong>
        </div>
      )}
    </section>
  )
}
