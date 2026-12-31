import { useState, useEffect } from 'react'
import TextInput from '../components/Form/TextInput.jsx'
import FormActions from '../components/Form/FormActions.jsx'
import { apiRequest } from '../services/apiClient.js'
import SelectInput from '../components/Form/SelectInput.jsx'
import {
  getProvinces,
  getWardsByProvince,
} from '../services/LocationService.js'

const PRICING = {
  STANDARD: { base: 20000, step: 5000 },
  EXPRESS: { base: 32000, step: 8000 },
  SAME_DAY: { base: 48000, step: 12000 },
}

function formatVndInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (!digits) return ''
  return Number(digits).toLocaleString('vi-VN')
}

function parseVndInput(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

function calculateShippingFee({
  weight,
  length,
  width,
  height,
  serviceType,
  declaredValue,
  pricingRules,
}) {
  const realW = Math.max(0, Number(weight) || 0)
  const l = Math.max(0, Number(length) || 0)
  const w = Math.max(0, Number(width) || 0)
  const h = Math.max(0, Number(height) || 0)
  const volW = l > 0 && w > 0 && h > 0 ? (l * w * h) / 6000 : 0
  const chargeableWeight = Math.max(realW, volW, 0.5)
  const activePricing = pricingRules || PRICING
  const rule = activePricing[serviceType] || activePricing.STANDARD || PRICING.STANDARD
  const extraSteps = Math.max(0, Math.ceil((chargeableWeight - 0.5) / 0.5))
  const baseFee = Number(rule.base || 0) + extraSteps * Number(rule.step || 0)
  const declared = parseVndInput(declaredValue)
  const threshold = Number(rule.insuranceThreshold ?? 1000000)
  const rate = Number(rule.insuranceRate ?? 0.005)
  const insurance =
    declared >= threshold ? Math.round((declared * rate) / 1000) * 1000 : 0
  return {
    total: baseFee + insurance,
    baseFee,
    insurance,
    volWeight: Number(volW.toFixed(2)),
    chargeableWeight: Number(chargeableWeight.toFixed(2)),
  }
}
function CreateOrderPage({ onCancel }) {
  const [senderName, setSenderName] = useState('')
  const [senderPhone, setSenderPhone] = useState('')
  const [receiverName, setReceiverName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [receiverAddress, setReceiverAddress] = useState('')
  const [shopOrderCode, setShopOrderCode] = useState('')
  const [receiverProvinceCode, setReceiverProvinceCode] = useState('')
  const [receiverWardCode, setReceiverWardCode] = useState('')
  const [provinces, setProvinces] = useState([])
  const [locationError, setLocationError] = useState('')
  const [wards, setWards] = useState([])
  const [senderAddress, setSenderAddress] = useState('')
  const [receiverPhone, setReceiverPhone] = useState('')
  const [serviceType, setServiceType] = useState('STANDARD')
  const [itemName, setItemName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [totalWeight, setTotalWeight] = useState('0.5')
  const [shippingFee, setShippingFee] = useState('0')
  const [codAmount, setCodAmount] = useState('0')
  const [declaredValue, setDeclaredValue] = useState('0')
  const [note, setNote] = useState('')
  const [lengthCm, setLengthCm] = useState('')
  const [widthCm, setWidthCm] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [feeEstimate, setFeeEstimate] = useState(null)
  const [savedProducts, setSavedProducts] = useState([])
  const [selectedSkuId, setSelectedSkuId] = useState('')
  const [pricingRules, setPricingRules] = useState(PRICING)

  useEffect(() => {
    apiRequest('/api/products')
      .then((list) => {
        if (Array.isArray(list)) setSavedProducts(list)
      })
      .catch(() => {})
    apiRequest('/api/settings/pricing')
      .then((rows) => {
        if (!Array.isArray(rows) || rows.length === 0) return
        const next = { ...PRICING }
        rows.forEach((r) => {
          next[r.serviceType] = {
            base: Number(r.baseFee),
            step: Number(r.stepFee),
            insuranceThreshold: Number(r.insuranceThreshold),
            insuranceRate: Number(r.insuranceRate),
          }
        })
        setPricingRules(next)
      })
      .catch(() => {})
  }, [])

  function handleSelectSku(skuId) {
    setSelectedSkuId(skuId)
    const picked = savedProducts.find((p) => String(p.id) === String(skuId))
    if (!picked) return
    setItemName(picked.name || '')
    setTotalWeight(String(picked.weightKg ?? 0.5))
    setLengthCm(picked.lengthCm ? String(Number(picked.lengthCm)) : '')
    setWidthCm(picked.widthCm ? String(Number(picked.widthCm)) : '')
    setHeightCm(picked.heightCm ? String(Number(picked.heightCm)) : '')
    setDeclaredValue(String(Math.round(Number(picked.declaredValue || 0))))
    setCodAmount(String(Math.round(Number(picked.defaultCod || 0))))
    if (picked.note) setNote(picked.note)
  }

  useEffect(() => {
    let cancelled = false

    async function loadProvinces() {
      try {
        const data = await getProvinces()

        if (!cancelled) {
          setProvinces(data)
        }
      } catch (error) {
        if (!cancelled) {
          setLocationError(error.message)
        }
      }
    }
    loadProvinces()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    apiRequest('/api/profile')
      .then((me) => {
        if (me.fullName) setSenderName((prev) => prev || me.fullName)
        if (me.phone) setSenderPhone((prev) => prev || me.phone)
        if (me.defaultAddress)
          setSenderAddress((prev) => prev || me.defaultAddress)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const est = calculateShippingFee({
      weight: totalWeight,
      length: lengthCm,
      width: widthCm,
      height: heightCm,
      serviceType,
      declaredValue,
      pricingRules,
    })
    setFeeEstimate(est)
    setShippingFee(String(est.total))
  }, [totalWeight, lengthCm, widthCm, heightCm, serviceType, declaredValue, pricingRules])

  async function handleSubmit(event) {
    event.preventDefault()
    if (isCreating) return

    setCreateError('')

    if (!senderName.trim() || !receiverName.trim()) {
      setCreateError('Vui lòng nhập tên người gửi và người nhận.')
      return
    }

    if (
      !/^0[0-9]{9}$/.test(senderPhone.trim()) ||
      !/^0[0-9]{9}$/.test(receiverPhone.trim())
    ) {
      setCreateError(
        'Số điện thoại người gửi và người nhận phải gồm 10 chữ số, bắt đầu bằng 0.',
      )
      return
    }

    const feeNum = parseVndInput(shippingFee)
    const codNum = parseVndInput(codAmount)
    const declaredNum = parseVndInput(declaredValue)
    const weightNum = Number(totalWeight) || 0

    if (weightNum < 0 || weightNum > 100000) {
      setCreateError('Trọng lượng phải từ 0 đến 100.000 kg.')
      return
    }
    if (declaredNum > 1000000000) {
      setCreateError('Giá trị khai báo tối đa 1.000.000.000 ₫ (1 tỷ).')
      return
    }
    if (codNum > 1000000000) {
      setCreateError('Tiền COD tối đa 1.000.000.000 ₫ (1 tỷ).')
      return
    }
    if (feeNum > 1000000000) {
      setCreateError('Cước phí tối đa 1.000.000.000 ₫ (1 tỷ).')
      return
    }

    setIsCreating(true)

    try {
      await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderPhone: senderPhone.trim(),
          senderAddress: senderAddress.trim(),
          receiverName: receiverName.trim(),
          receiverPhone: receiverPhone.trim(),
          receiverAddress: receiverAddress.trim(),
          receiverProvinceCode,
          receiverWardCode,
          shopOrderCode: shopOrderCode.trim(),
          serviceType,
          itemName: itemName.trim(),
          quantity: Number(quantity) || 1,
          totalWeight: weightNum,
          shippingFee: feeNum,
          codAmount: codNum,
          declaredValue: declaredNum,
          note: note.trim(),
        }),
      })
      onCancel()
    } catch (error) {
      setCreateError(error.message)
    } finally {
      setIsCreating(false)
    }
  }
  useEffect(() => {
    let cancelled = false

    setWards([])
    setReceiverWardCode('')

    if (!receiverProvinceCode) return

    async function loadWards() {
      setLocationError('')

      try {
        const data = await getWardsByProvince(receiverProvinceCode)

        if (!cancelled) {
          setWards(data)
        }
      } catch (error) {
        if (!cancelled) {
          setLocationError(error.message)
        }
      }
    }

    loadWards()

    return () => {
      cancelled = true
    }
  }, [receiverProvinceCode])
  return (
    <section className="orders-page">
      <div className="page-heading">
        <div>
          <h2>Tạo đơn hàng mới</h2>
          <p>Nhập thông tin người gửi, người nhận và hàng hóa.</p>
        </div>

        <button className="secondary-button" type="button" onClick={onCancel}>
          Quay lại danh sách
        </button>
      </div>

      <article className="panel">
        <div className="panel-heading">
          <h3>Thông tin vận đơn</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <h4 className="form-section-title">1. Thông tin người gửi</h4>

            <TextInput
              label="Tên người gửi"
              name="senderName"
              value={senderName}
              onChange={(event) => setSenderName(event.target.value)}
              placeholder="Nhập tên người gửi"
              required
            />

            <TextInput
              label="Số điện thoại người gửi"
              name="senderPhone"
              type="tel"
              value={senderPhone}
              onChange={(event) => setSenderPhone(event.target.value)}
              placeholder="Ví dụ: 0901234567"
              required
            />

            <div style={{ gridColumn: '1 / -1' }}>
              <TextInput
                label="Địa chỉ người gửi"
                name="senderAddress"
                value={senderAddress}
                onChange={(event) => setSenderAddress(event.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP lấy hàng"
                required
              />
            </div>

            <h4 className="form-section-title">2. Thông tin người nhận</h4>

            <TextInput
              label="Tên người nhận"
              name="receiverName"
              value={receiverName}
              onChange={(event) => setReceiverName(event.target.value)}
              placeholder="Nhập tên người nhận"
              required
            />

            <TextInput
              label="Số điện thoại người nhận"
              name="receiverPhone"
              type="tel"
              value={receiverPhone}
              onChange={(event) => setReceiverPhone(event.target.value)}
              placeholder="Ví dụ: 0912345678"
              required
            />

            <SelectInput
              label="Tỉnh / Thành phố người nhận"
              name="receiverProvinceCode"
              value={receiverProvinceCode}
              onChange={(event) => {
                setReceiverProvinceCode(event.target.value)
                setReceiverWardCode('')
              }}
              options={provinces.map((province) => ({
                value: String(province.code),
                label: province.name,
              }))}
              required
            />

            <SelectInput
              label="Phường / Xã người nhận"
              name="receiverWardCode"
              value={receiverWardCode}
              onChange={(event) => setReceiverWardCode(event.target.value)}
              options={wards.map((ward) => ({
                value: String(ward.code),
                label: ward.name,
              }))}
              required
            />

            <div style={{ gridColumn: '1 / -1' }}>
              <TextInput
                label="Địa chỉ chi tiết người nhận"
                name="receiverAddress"
                value={receiverAddress}
                onChange={(event) => setReceiverAddress(event.target.value)}
                placeholder="Nhập địa chỉ (Số nhà/đường/tòa nhà...)"
                required
              />
            </div>

            <h4 className="form-section-title">3. Hàng hóa & Dịch vụ</h4>

            {savedProducts.length > 0 && (
              <div style={{ gridColumn: '1 / -1' }}>
                <SelectInput
                  label="Chọn nhanh từ Sản phẩm (SKU)"
                  name="quickSku"
                  value={selectedSkuId}
                  onChange={(event) => handleSelectSku(event.target.value)}
                  placeholder="-- Chọn sản phẩm đã lưu để tự điền --"
                  options={savedProducts.map((p) => ({
                    value: String(p.id),
                    label: `${p.skuCode} · ${p.name} (${Number(p.weightKg)} kg)`,
                  }))}
                />
              </div>
            )}

            <TextInput
              label="Mã đơn hàng của shop"
              name="shopOrderCode"
              value={shopOrderCode}
              onChange={(event) => setShopOrderCode(event.target.value)}
              placeholder="Nhập mã đơn hàng riêng của shop (tùy chọn)"
            />

            <SelectInput
              label="Loại dịch vụ"
              name="serviceType"
              value={serviceType}
              onChange={(event) => setServiceType(event.target.value)}
              options={[
                { value: 'STANDARD', label: 'Tiêu chuẩn (STANDARD)' },
                { value: 'EXPRESS', label: 'Nhanh (EXPRESS)' },
                { value: 'SAME_DAY', label: 'Hỏa tốc trong ngày (SAME_DAY)' },
              ]}
              required
            />

            <TextInput
              label="Nội dung hàng hóa"
              name="itemName"
              value={itemName}
              onChange={(event) => setItemName(event.target.value)}
              placeholder="Ví dụ: Áo thun nam, mỹ phẩm..."
              required
            />

            <TextInput
              label="Số lượng"
              name="quantity"
              type="number"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
            />

            <div className="dims-row">
              <TextInput
                label="Dài (cm, tùy chọn)"
                name="lengthCm"
                type="number"
                value={lengthCm}
                onChange={(event) => setLengthCm(event.target.value)}
              />

              <TextInput
                label="Rộng (cm, tùy chọn)"
                name="widthCm"
                type="number"
                value={widthCm}
                onChange={(event) => setWidthCm(event.target.value)}
              />

              <TextInput
                label="Cao (cm, tùy chọn)"
                name="heightCm"
                type="number"
                value={heightCm}
                onChange={(event) => setHeightCm(event.target.value)}
              />
            </div>

            <TextInput
              label="Trọng lượng (kg)"
              name="totalWeight"
              type="number"
              value={totalWeight}
              onChange={(event) => setTotalWeight(event.target.value)}
              required
            />

            <TextInput
              label="Cước phí (₫)"
              name="shippingFee"
              type="text"
              inputMode="numeric"
              value={formatVndInput(shippingFee)}
              onChange={(event) =>
                setShippingFee(event.target.value.replace(/\D/g, ''))
              }
              placeholder="0"
            />

            <TextInput
              label="Tiền thu hộ COD (₫)"
              name="codAmount"
              type="text"
              inputMode="numeric"
              value={formatVndInput(codAmount)}
              onChange={(event) =>
                setCodAmount(event.target.value.replace(/\D/g, ''))
              }
              placeholder="0"
            />

            <TextInput
              label="Giá trị khai báo (₫)"
              name="declaredValue"
              type="text"
              inputMode="numeric"
              value={formatVndInput(declaredValue)}
              onChange={(event) =>
                setDeclaredValue(event.target.value.replace(/\D/g, ''))
              }
              placeholder="0"
            />

            <TextInput
              label="Ghi chú giao hàng"
              name="note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ví dụ: Cho xem hàng, gọi trước khi giao..."
            />
          </div>
          {feeEstimate && (
            <div
              style={{
                margin: '14px 0',
                padding: '12px 16px',
                borderRadius: 12,
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e3a8a',
                fontSize: 13,
              }}
            >
              <strong>Tạm tính cước tự động: </strong>
              <strong>{feeEstimate.total.toLocaleString('vi-VN')} ₫</strong>
              {' · '}Cân tính cước:{' '}
              <strong>{feeEstimate.chargeableWeight} kg</strong>
              {feeEstimate.volWeight > 0 &&
                ` (quy đổi: ${feeEstimate.volWeight} kg)`}
              {feeEstimate.insurance > 0 &&
                ` · Bảo hiểm 0.5%: ${feeEstimate.insurance.toLocaleString('vi-VN')} ₫`}
            </div>
          )}
          {locationError && <p role="alert">{locationError}</p>}
          {createError && <p role="alert">{createError}</p>}

          <FormActions
            onCancel={onCancel}
            submitLabel="Tạo đơn hàng"
            loading={isCreating}
          />
        </form>
      </article>
    </section>
  )
}

export default CreateOrderPage
