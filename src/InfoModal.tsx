import { useEffect, useState } from 'react'
import { UsageTab, ScienceTab } from './Instructions'

type InfoModalProps = {
  onClose: () => void
}

export function InfoModal({ onClose }: InfoModalProps) {
    const [tab, setTab] = useState<'usage' | 'science'>('usage')

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKey)
        return () => window.removeEventListener('keydown', handleKey)
    }, [onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button onClick={onClose} className="modal-close">✕</button>
            <h2>Galaxy Sim</h2>
            <div className="modal-tabs">
                <button className={tab === 'usage' ? 'active' : ''} onClick={() => setTab('usage')}>
                    How to use
                </button>
                <button className={tab === 'science' ? 'active' : ''} onClick={() => setTab('science')}>
                    The science
                </button>
            </div>
            {tab === 'usage' && <UsageTab />}
            {tab === 'science' && <ScienceTab />}
        </div>
    </div>
  )
}

export default InfoModal