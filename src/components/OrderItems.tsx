import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Check, Clock3, Minus, PackageSearch } from 'lucide-react'
import type { OrderItem } from '../domain/order'
import { filterItems, itemSorts, sortItems } from '../domain/itemView'
import type { ItemFilter, ItemSort } from '../domain/itemView'
import { SelectField } from './ui/SelectField'
import { lineTotal } from '../domain/totals'
import type { OrderSummary } from '../domain/totals'
import { formatMoney, positionCount } from '../utils/format'

const itemStatuses = {
  matched: { label: 'Подобрано', icon: Check },
  pending: { label: 'В подборе', icon: Clock3 },
  unmatched: { label: 'Не подобрана', icon: Minus },
} satisfies Record<OrderItem['status'], { label: string; icon: typeof Check }>

function ItemRow({ item }: { item: OrderItem }) {
  const sum = lineTotal(item)
  const matched = item.status === 'matched'
  const { label, icon: StatusIcon } = itemStatuses[item.status]
  return (
    <tr role="row" style={{ viewTransitionName: `order-item-${item.id}` }}>
      <td className="item-index" role="cell"><span className="mobile-label" aria-hidden="true">Позиция</span> {String(item.id).padStart(2, '0')}</td>
      <th className="item-request" role="rowheader" scope="row">
        <span className="mobile-label" aria-hidden="true">Ваш запрос</span>
        {item.clientName}
      </th>
      <td className="item-proposal" role="cell">
        <span className="mobile-label" aria-hidden="true">Предложение поставщика</span>
        <span className={'item-status ' + item.status}>
          <StatusIcon size={13} aria-hidden="true" />
          {label}
        </span>
        {matched && <span className="item-name">{item.supplierName}</span>}
        {item.status === 'pending' && <span className="item-name">Предложение ещё не сформировано</span>}
        {matched && item.supplierSku && <span className="item-sku">Арт. {item.supplierSku}</span>}
      </td>
      <td className="item-quantity" role="cell">
        <span className="mobile-label" aria-hidden="true">Количество</span>
        {item.quantity}&nbsp;{item.unit}
      </td>
      <td className="item-price" role="cell">
        <span className="mobile-label" aria-hidden="true">Цена за ед.</span>
        {matched ? formatMoney(item.unitPriceKopecks) : <span className="muted">{item.status === 'unmatched' ? 'Нет цены' : 'Неизвестна'}</span>}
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
  { id: 'unmatched', label: 'Не подобраны' },
] as const

const emptyStates: Record<ItemFilter, string> = {
  all: 'В заявке нет позиций.',
  matched: 'Подобранных товаров пока нет.',
  pending: 'Нет позиций в подборе.',
  unmatched: 'Нет позиций со статусом «Не подобрана».',
}

function transitionItems(update: () => void) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update()
    return
  }
  const transition = document.startViewTransition(() => flushSync(update))
  // A newer interaction can supersede the animation without cancelling its state update.
  void transition.ready.catch(() => undefined)
}

export function OrderItems({ items, summary }: { items: readonly OrderItem[]; summary: OrderSummary }) {
  const [filter, setFilter] = useState<ItemFilter>('all')
  const [sort, setSort] = useState<ItemSort>('original')
  const visible = sortItems(filterItems(items, filter), sort)
  const counts = { ...summary, all: summary.count }

  return (
    <section className="panel items-panel" aria-labelledby="items-heading" id="items">
      <div className="items-header">
        <h2 id="items-heading">Товары в заявке</h2>
        <div className="item-controls">
          <div className="item-filters" role="group" aria-label="Фильтр товарных позиций">
            {filters.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={id === filter}
                onClick={() => { if (id !== filter) transitionItems(() => setFilter(id)) }}>
                {label} <span>{counts[id]}</span>
              </button>
            ))}
          </div>
          <SelectField id="item-sort" label="Сортировка" value={sort} options={itemSorts} onChange={(value) => {
            const option = itemSorts.find(({ id }) => id === value)
            if (option && option.id !== sort) transitionItems(() => setSort(option.id))
          }} />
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
          <p>{emptyStates[filter]}</p>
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
