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

    if (!/^0[0-9]{9}$/.test(senderPhone.trim())) {
      setCreateError('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.')
      return
    }

    setIsCreating(true)

    try {
      await apiRequest('/api/shipments', {
        method: 'POST',
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderPhone: senderPhone.trim(),
          receiverName: receiverName.trim(),
          receiverAddress: receiverAddress.trim(),
          receiverProvinceCode,
          receiverWardCode,
          shopOrderCode: shopOrderCode.trim(),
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
              label="Tên người nhận"
              name="receiverName"
              value={receiverName}
              onChange={(event) => setReceiverName(event.target.value)}
              placeholder="Nhập tên người nhận"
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
