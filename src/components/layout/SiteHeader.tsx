import { Layers3 } from 'lucide-react'

export function SiteHeader() {
  return (
    <>
      <a className="skip-link" href="#main">К содержанию</a>
      <header className="site-header">
        <div className="frame header-inner">
          <div className="cabinet-name">
            <span className="cabinet-icon"><Layers3 size={21} strokeWidth={2.2} aria-hidden="true" /></span>
            Кабинет покупателя
          </div>
          <span className="training-label">Учебные данные</span>
        </div>
      </header>
    </>
  )
}
