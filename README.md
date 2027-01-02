# Go10Ngon — Luyện Gõ 10 Ngón & Kỹ Năng Chuột

Ứng dụng web tương tác giúp học sinh và người mới bắt đầu luyện gõ 10 ngón chuẩn, gõ tiếng Việt (Telex / VNI) và thao tác chuột thông qua lộ trình bài học cùng 11 trò chơi 2.5D/3D.

- **Trang web:** [luyengo.tinhocsaoviet.com](https://luyengo.tinhocsaoviet.com/)
- **Đơn vị phát triển:** Trung tâm Tin học Sao Việt

---

## Tính năng chính

- **Lộ trình 70 bài học (7 hòn đảo):** Chia nhóm từ hàng phím cơ sở, hàng trên, hàng dưới đến số và dấu câu. Hoàn thành bài từ **90% chính xác** để mở huy chương và tích lũy chuỗi ngày học (lưu trên `localStorage` của trình duyệt).
- **Hướng dẫn ngón tay 3D trực quan:** Mô phỏng đôi bàn tay 3D (WebGL2, tự chuyển sang SVG nếu thiết bị không hỗ trợ) chỉ rõ ngón tay cần bấm theo từng ký tự.
- **Luyện gõ văn bản tiếng Việt:** 27 bài đọc theo nhiều chủ đề, hỗ trợ đầy đủ bộ gõ **Telex** và **VNI**, đo tốc độ **WPM** và độ chính xác theo thời gian thực.
- **6 trò chơi luyện phím:**
  - *Chiến Cơ Không Gian* (3D)
  - *Bảo Vệ Trái Đất*
  - *Bong Bóng Đại Dương*
  - *Chiến Binh Mech*
  - *Thám Hiểm Vũ Trụ*
  - *Pháo Thủ Diệt Zombie*
- **5 trò chơi luyện chuột 3D:**
  - *Nỏ Xạ Thủ* (Click chính xác & tốc độ)
  - *Hành Trình Hiệp Sĩ* (Kéo thả qua 24 màn)
  - *Thợ Lặn Đại Dương* (Di chuyển & điều khiển chuột)
  - *Song Kiếm Hộ Thành* (Click trái / phải)
  - *Cá Lớn Nuốt Cá Bé* (Di chuột linh hoạt)
- **Tối ưu trải nghiệm:** Hỗ trợ giao diện Sáng / Tối, đóng gói sẵn Tailwind CSS cùng phông chữ `Baloo 2` & `Nunito` để hiển thị nhanh và ổn định.

---

## Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, Vite 6
- **Giao diện:** Tailwind CSS 3, CSS thuần, `@fontsource-variable/baloo-2`, `@fontsource-variable/nunito`
- **Đồ họa 3D:** Three.js

---

## Cài đặt & Chạy trên máy

Yêu cầu **Node.js 20+** và **npm**.

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy môi trường phát triển (mặc định http://localhost:3000)
npm run dev

# 3. Kiểm tra kiểu TypeScript
npx tsc --noEmit

# 4. Đóng gói bản phát hành (xuất ra thư mục dist/)
npm run build

# 5. Xem trước bản build trên máy
npm run preview
```

---

## Cấu trúc thư mục

```text
├── App.tsx              # Điều hướng màn hình, trạng thái bài học & tiến độ
├── constants.ts         # Dữ liệu 70 bài học, 27 văn bản & bố cục bàn phím
├── types.ts             # Định nghĩa kiểu dữ liệu TypeScript
├── components/          # Trang chủ, khu vực luyện gõ, bàn tay 3D & 11 trò chơi
├── utils/               # Bộ gõ Telex/VNI, mô hình 3D, âm thanh & lưu tiến độ
├── public/              # Logo, ảnh trang chủ & album lớp học
└── vite.config.ts       # Cấu hình Vite (base: './')
```

---

## Triển khai (Deploy)

Dự án xuất ra hoàn toàn là tệp tĩnh (Static SPA), không cần backend hay biến môi trường:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- Hỗ trợ triển khai trên tên miền gốc (ví dụ `https://luyengo.tinhocsaoviet.com/`) hoặc đường dẫn con nhờ cấu hình `base: './'`.
