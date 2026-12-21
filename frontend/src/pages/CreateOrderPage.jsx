import { useState, useEffect } from 'react'
import TextInput from '../components/Form/TextInput.jsx'
import FormActions from '../components/Form/FormActions.jsx'
import { apiRequest } from '../services/apiClient.js'
import SelectInput from '../components/Form/SelectInput.jsx'
import {
  getProvinces,
  getWardsByProvince,
} from '../services/LocationService.js'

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
          totalWeight: Number(totalWeight) || 0,
          shippingFee: Number(shippingFee) || 0,
          codAmount: Number(codAmount) || 0,
          declaredValue: Number(declaredValue) || 0,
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

            <TextInput
              label="Địa chỉ người gửi"
              name="senderAddress"
              value={senderAddress}
              onChange={(event) => setSenderAddress(event.target.value)}
              placeholder="Nhập địa chỉ lấy hàng"
              required
            />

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

            <TextInput
              label="Địa chỉ chi tiết người nhận"
              name="receiverAddress"
              value={receiverAddress}
              onChange={(event) => setReceiverAddress(event.target.value)}
              placeholder="Nhập địa chỉ(Số nhà/đường/tòa nhà...)"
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
              type="number"
              value={shippingFee}
              onChange={(event) => setShippingFee(event.target.value)}
            />

            <TextInput
              label="Tiền thu hộ COD (₫)"
              name="codAmount"
              type="number"
              value={codAmount}
              onChange={(event) => setCodAmount(event.target.value)}
            />

            <TextInput
              label="Giá trị khai báo (₫)"
              name="declaredValue"
              type="number"
              value={declaredValue}
              onChange={(event) => setDeclaredValue(event.target.value)}
            />

            <TextInput
              label="Ghi chú giao hàng"
              name="note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Ví dụ: Cho xem hàng, gọi trước khi giao..."
            />
          </div>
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
