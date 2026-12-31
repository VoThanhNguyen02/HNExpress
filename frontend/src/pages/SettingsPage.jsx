import { useEffect, useState } from 'react'
import { apiRequest } from '../services/apiClient.js'
import { useI18n } from '../i18n/I18nContext.jsx'

const SERVICE_LABELS = {
  STANDARD: { vi: 'Tiêu chuẩn', en: 'Standard' },
  EXPRESS: { vi: 'Nhanh', en: 'Express' },
  SAME_DAY: { vi: 'Hỏa tốc trong ngày', en: 'Same-day' },
}

export default function SettingsPage({ user }) {
  const { lang, setLang, t } = useI18n()
  const isAdmin = (user?.roles || []).includes('ADMIN')

  const [rates, setRates] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    apiRequest('/api/settings/pricing')
      .then((rows) => setRates(rows))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  function updateField(index, field, value) {
    setRates((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    )
  }

  async function handleSavePricing(event) {
    event.preventDefault()
    if (!isAdmin || saving) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const payload = rates.map((r) => ({
        serviceType: r.serviceType,
        displayName: r.displayName,
        baseFee: Number(r.baseFee) || 0,
        stepFee: Number(r.stepFee) || 0,
        insuranceThreshold: Number(r.insuranceThreshold) || 0,
        insuranceRate: Number(r.insuranceRate) || 0,
      }))
      const res = await apiRequest('/api/settings/pricing', {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setNotice(res?.message || (lang === 'en' ? 'Shipping rates saved.' : 'Đã lưu bảng giá.'))
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>{t('page.settings.title')}</h2>
          <p>{t('page.settings.sub')}</p>
        </div>
      </div>

      <article className="panel" style={{ marginBottom: 16 }}>
        <h3>{t('settings.langTitle')}</h3>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>
          {t('settings.langSub')}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={lang === 'vi' ? 'primary-button' : 'secondary-button'}
            onClick={() => setLang('vi')}
          >
            VI · Tiếng Việt
          </button>
          <button
            type="button"
            className={lang === 'en' ? 'primary-button' : 'secondary-button'}
            onClick={() => setLang('en')}
          >
            EN · English
          </button>
        </div>
      </article>

      <article className="panel">
        <h3>{t('settings.pricingTitle')}</h3>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>
          {t('settings.pricingSub')}
        </p>

        {!isAdmin && (
          <p style={{ fontSize: 13, color: '#b45309', background: '#fef3c7', padding: '10px 12px', borderRadius: 10 }}>
            {t('settings.adminOnlyNote')}
          </p>
        )}

        {error && <p className="login-error" role="alert">{error}</p>}
        {notice && (
          <p style={{ color: '#0f766e', background: '#f0fdfa', border: '1px solid #99f6e4', padding: '10px 14px', borderRadius: 10 }}>
            {notice}
          </p>
        )}

        {loading ? (
          <p>{t('common.loading')}</p>
        ) : (
          <form onSubmit={handleSavePricing}>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{lang === 'en' ? 'Service' : 'Gói dịch vụ'}</th>
                    <th>{lang === 'en' ? 'Base (0.5kg)' : 'Cơ bản (0.5kg)'}</th>
                    <th>{lang === 'en' ? 'Extra / 0.5kg' : 'Thêm / 0.5kg'}</th>
                    <th>{lang === 'en' ? 'Ins. threshold' : 'Ngưỡng bảo hiểm'}</th>
                    <th>{lang === 'en' ? 'Ins. rate' : 'Tỷ lệ BH'}</th>
                  </tr>
                </thead>
                <tbody>
                  {rates.map((r, idx) => {
                    const labelMeta = SERVICE_LABELS[r.serviceType]
                    const label = labelMeta
                      ? lang === 'en' ? labelMeta.en : labelMeta.vi
                      : r.displayName || r.serviceType
                    return (
                      <tr key={r.serviceType}>
                        <td>
                          <strong>{label}</strong>
                        </td>
                        <td>
                          {isAdmin ? (
                            <input
                              type="number"
                              min="0"
                              className="pricing-input"
                              value={r.baseFee}
                              onChange={(e) => updateField(idx, 'baseFee', e.target.value)}
                            />
                          ) : (
                            <span>{Number(r.baseFee || 0).toLocaleString('vi-VN')} ₫</span>
                          )}
                        </td>
                        <td>
                          {isAdmin ? (
                            <input
                              type="number"
                              min="0"
                              className="pricing-input"
                              value={r.stepFee}
                              onChange={(e) => updateField(idx, 'stepFee', e.target.value)}
                            />
                          ) : (
                            <span>{Number(r.stepFee || 0).toLocaleString('vi-VN')} ₫</span>
                          )}
                        </td>
                        <td>
                          {isAdmin ? (
                            <input
                              type="number"
                              min="0"
                              className="pricing-input"
                              value={r.insuranceThreshold}
                              onChange={(e) => updateField(idx, 'insuranceThreshold', e.target.value)}
                            />
                          ) : (
                            <span>{Number(r.insuranceThreshold || 0).toLocaleString('vi-VN')} ₫</span>
                          )}
                        </td>
                        <td>
                          {isAdmin ? (
                            <input
                              type="number"
                              step="0.001"
                              min="0"
                              max="0.5"
                              className="pricing-input"
                              value={r.insuranceRate}
                              onChange={(e) => updateField(idx, 'insuranceRate', e.target.value)}
                            />
                          ) : (
                            <span>{(Number(r.insuranceRate || 0) * 100).toFixed(1).replace(/\.0$/, '')}%</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {isAdmin && (
              <button
                className="primary-button"
                type="submit"
                disabled={saving}
                style={{ marginTop: 14 }}
              >
                {saving ? t('settings.saving') : t('settings.savePricing')}
              </button>
            )}
          </form>
        )}
      </article>
    </section>
  )
}
