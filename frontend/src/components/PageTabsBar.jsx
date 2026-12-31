export default function PageTabsBar({ tabs, activeId, onChange }) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 16,
        padding: 6,
        borderRadius: 14,
        background: '#ffffff',
        border: '1px solid #e6ebf3',
        width: 'fit-content',
        maxWidth: '100%',
      }}
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            style={{
              minHeight: 36,
              padding: '0 16px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: active ? 700 : 600,
              background: active
                ? 'linear-gradient(135deg, #2563eb, #1d4ed8)'
                : 'transparent',
              color: active ? '#ffffff' : '#475569',
              boxShadow: active ? '0 4px 12px rgba(37, 99, 235, 0.25)' : 'none',
              transition: 'all 0.14s ease',
            }}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
