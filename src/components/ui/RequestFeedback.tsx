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
    <>
      <div className="order-heading">
        <div role="status"><h1>Загружаем заявку…</h1></div>
        <div className="order-buyer order-buyer-placeholder" aria-hidden="true" />
      </div>
      <div className="order-update" aria-hidden="true" />
      <div className="overview" aria-hidden="true">
        <div className="panel skeleton-panel progress-panel" />
        <div className="panel skeleton-panel finance-panel" />
      </div>
      <div className="panel skeleton-panel skeleton-details" aria-hidden="true" />
    </>
  )
}
