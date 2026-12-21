const LOCATION_API_URL = 'https://provinces.open-api.vn/api/v2'

export async function getProvinces() {
  const response = await fetch(`${LOCATION_API_URL}/p/`)

  if (!response.ok) {
    throw new Error('Không tải được danh sách tỉnh/thành.')
  }

  return response.json()
}

export async function getWardsByProvince(provinceCode) {
  if (!provinceCode) return []

  const response = await fetch(
    `${LOCATION_API_URL}/w/?province=${encodeURIComponent(provinceCode)}`,
  )

  if (!response.ok) {
    throw new Error('Không tải được danh sách phường/xã.')
  }

  return response.json()
}
