import { useMemo, useState } from 'react'

const faqCategories = [
  'Tất cả',
  'Gửi hàng & Cước phí',
  'COD & Đối soát',
  'Theo dõi & Giao nhận',
  'Tài khoản & App Shipper',
]

const faqItems = [
  {
    category: 'Gửi hàng & Cước phí',
    q: 'Cước phí vận chuyển được tính như thế nào?',
    a: 'HN Express lấy MAX giữa cân nặng thực tế và cân nặng quy đổi (Dài × Rộng × Cao / 6000, đơn vị cm). Giá 0.5kg đầu: Tiêu chuẩn 20.000₫, Nhanh 32.000₫, Hỏa tốc 48.000₫; mỗi 0.5kg tiếp theo cộng thêm lần lượt 5.000₫ / 8.000₫ / 12.000₫.',
  },
  {
    category: 'Gửi hàng & Cước phí',
    q: 'Hàng giá trị cao có phí bảo hiểm không?',
    a: 'Với đơn khai giá từ 1.000.000₫ trở lên, hệ thống tự động cộng phí bảo hiểm 0.5% giá trị khai báo (làm tròn đến 1.000₫).',
  },
  {
    category: 'Gửi hàng & Cước phí',
    q: 'Tôi có thể hủy đơn hàng đã tạo không?',
    a: 'Có. Bạn có thể hủy khi đơn chưa kết thúc (chưa Giao thành công / Đã hoàn / Đã hủy). Vào trang Đơn hàng, tích chọn đơn rồi bấm nút Hủy (N).',
  },
  {
    category: 'COD & Đối soát',
    q: 'Quy trình đối soát tiền thu hộ COD diễn ra thế nào?',
    a: 'Quy trình 2 bước minh bạch: (1) Khi shipper giao thành công, COD tự ghi nhận vào ví giữ tiền → cuối ngày shipper nộp tiền về công ty. (2) Kế toán/Admin xác nhận đối soát và chuyển khoản trả COD lại cho shop.',
  },
  {
    category: 'COD & Đối soát',
    q: 'Shop có thể xem tổng COD của mình ở đâu?',
    a: 'Khách hàng xem trong trang Đơn của tôi hoặc Dashboard. Nhân viên vận hành xem chi tiết từng đợt đối soát tại mục COD & Đối soát.',
  },
  {
    category: 'Theo dõi & Giao nhận',
    q: 'Khách không có tài khoản có tra cứu được vận đơn không?',
    a: 'Có! Mở đường dẫn /tracking (hoặc quét mã QR trên tem vận đơn A6/K80). SĐT và địa chỉ sẽ được tự động che một phần để bảo vệ thông tin riêng tư.',
  },
  {
    category: 'Theo dõi & Giao nhận',
    q: 'Nếu giao thất bại thì giao lại mấy lần?',
    a: 'Tối đa 3 lần giao. Khi shipper báo giao thất bại lần 3, hệ thống tự động chuyển đơn sang trạng thái Đang hoàn hàng (RETURNING).',
  },
  {
    category: 'Theo dõi & Giao nhận',
    q: 'Làm sao để kiểm chứng shipper đã giao hàng thật?',
    a: 'Khi giao thành công trên App Shipper, shipper chụp ảnh kiện hàng (POD), thu chữ ký điện tử của người nhận và lưu tọa độ GPS. Mở Chi tiết đơn hàng trên web để xem ảnh phóng to và link Google Maps.',
  },
  {
    category: 'Tài khoản & App Shipper',
    q: 'Vì sao tôi tạo đơn hàng bị báo thiếu số điện thoại?',
    a: 'Khi đăng ký nhanh bằng email, SĐT được để tùy chọn. Trước khi tạo đơn lần đầu, hãy bấm avatar góc phải trên → Thông tin tài khoản để bổ sung SĐT 10 chữ số (bắt đầu bằng 0).',
  },
  {
    category: 'Tài khoản & App Shipper',
    q: 'Cách kích hoạt tài khoản shipper bằng mã QR?',
    a: 'Admin vào mục Shipper → bấm Tạo QR kích hoạt (mã chỉ dùng 1 lần, hạn 24 giờ). Shipper quét QR, tự đặt mật khẩu mới và đăng nhập App Shipper. Nếu test khác Wi-Fi thì dán link HTTPS tunnel vào ô URL trong popup QR.',
  },
]

export default function FaqPage() {
  const [category, setCategory] = useState('Tất cả')
  const [keyword, setKeyword] = useState('')
  const [openIndex, setOpenIndex] = useState(0)

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    return faqItems.filter((item) => {
      const matchCat = category === 'Tất cả' || item.category === category
      const matchKw =
        !kw ||
        item.q.toLowerCase().includes(kw) ||
        item.a.toLowerCase().includes(kw)
      return matchCat && matchKw
    })
  }, [category, keyword])

  return (
    <section className="faq-page">
      <div className="faq-hero">
        <h2>Trung tâm trợ giúp &amp; FAQ</h2>
        <p>Tìm nhanh câu trả lời về cước phí, COD, giao nhận và App Shipper</p>
        <input
          type="text"
          className="faq-search"
          placeholder="Gõ từ khóa (ví dụ: COD, cước, hủy đơn, QR, SĐT...)"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className="faq-cats">
        {faqCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={category === cat ? 'is-active' : ''}
            onClick={() => {
              setCategory(cat)
              setOpenIndex(0)
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="faq-list">
        {filtered.length === 0 ? (
          <article className="panel" style={{ textAlign: 'center' }}>
            <p>
              Không tìm thấy câu hỏi phù hợp. Thử mở nút 💬 Trợ lý ở góc phải
              dưới để hỏi trực tiếp nhé!
            </p>
          </article>
        ) : (
          filtered.map((item, idx) => {
            const isOpen = openIndex === idx
            return (
              <article
                key={item.q}
                className={`faq-item ${isOpen ? 'is-open' : ''}`}
              >
                <button
                  type="button"
                  className="faq-q"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                >
                  <div>
                    <small>{item.category}</small>
                    <strong>{item.q}</strong>
                  </div>
                  <span className="faq-arrow">{isOpen ? '−' : '+'}</span>
                </button>
                {isOpen && <div className="faq-a">{item.a}</div>}
              </article>
            )
          })
        )}
      </div>
    </section>
  )
}
