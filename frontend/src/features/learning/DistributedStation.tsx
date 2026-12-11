import type { ReactNode } from 'react'
import './distributed-station.css'

export function Station({title,children,variant}: {title:string;children:ReactNode;variant?:string}){
  return <section className={['ds-station',variant].filter(Boolean).join(' ')} aria-label={title}>
    <h3>{title}</h3>
    {children}
  </section>
}

export function Readout({children,tone}: {children:ReactNode;tone?:'pass'|'hold'}){
  return <p className="ds-readout" role="status" data-tone={tone}>{children}</p>
}
