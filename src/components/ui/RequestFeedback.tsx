export function RequestError({ message, retry, context }: { message: string; retry: () => void; context?: string }) {
  return (
    <div className="request-error">
      <p role="alert">{message} {context}</p>
      <button type="button" onClick={retry}>Повторить запрос</button>
    </div>
  )
}

export function OrderSkeleton() {
  return (
    <div className="loading-order">
      <h1 role="status">Загружаем заявку…</h1>
      <div className="overview" aria-hidden="true">
        <div className="panel skeleton-panel" />
        <div className="panel skeleton-panel" />
      </div>
      <div className="panel skeleton-panel skeleton-details" aria-hidden="true" />
    </div>
  )
}
