# Go10Ngon · Bản làm việc trong Codex

Ngày 31/12/2026, dự án được sao chép từ `Khanh\Go10Ngonv3_clone` sang `Khanh\Sách Tin Học\Go10Ngonv3_clone`. Hai thư mục độc lập. Tiếp tục sửa trong thư mục chứa tệp này. Các thay đổi sau khi sao chép sẽ không tự đồng bộ.

## Mở game trên Windows

1. Nếu máy chủ đang chạy, mở [Go10Ngon](http://localhost:3000/) trên trình duyệt.
2. Nếu chưa chạy, nhấp đúp `Chay-Game.bat`. Giữ cửa sổ lệnh mở khi chơi. Khi muốn dừng, nhấn Ctrl+C trong cửa sổ đó.
3. Dùng cùng trình duyệt, hồ sơ và địa chỉ để xem lại điểm và tiến độ đã lưu. Các game lưu dữ liệu trong `localStorage` của trình duyệt. Dữ liệu này không nằm trong thư mục mã nguồn.

Tailwind CSS và phông Baloo 2, Nunito được đóng gói tại máy. Sau khi cài thư viện, giao diện chính không cần tải Tailwind qua mạng.

## Tiếp tục phát triển

Mở thư mục này trong Codex. Lần kiểm tra đầu dùng Node.js 24.12.0 và npm 11.6.2. Nếu cần cài lại thư viện, chạy `npm.cmd ci` theo `package-lock.json`. Dùng PowerShell tại thư mục này.

| Công việc | Lệnh |
| --- | --- |
| Chạy trên máy cá nhân | `npm.cmd run dev -- --host localhost --port 3000 --strictPort` |
| Kiểm tra TypeScript | `.\node_modules\.bin\tsc.cmd --noEmit` |
| Tạo bản phát hành trong `dist` | `npm.cmd run build` |

## Những phần chính

| Muốn chỉnh | Tệp hoặc thư mục |
| --- | --- |
| Trang chủ, ảnh bìa, bộ lọc và nút chơi | `components/LandingPage.tsx`, `src/assets/images/`, `public/` |
| Chuyển màn hình, điều kiện qua bài từ 90% chính xác | `App.tsx` |
| 70 bài học thuộc 7 nhóm và 27 văn bản luyện gõ | `constants.ts`, `components/TypingArea.tsx`, `components/VietnamesePractice.tsx` |
| Gõ tiếng Việt Telex và VNI | `utils/vietnameseTyping.ts` |
| 6 game luyện phím và 5 game luyện chuột | `components/GameMenu.tsx`, `components/MouseGameMenu.tsx`, các tệp `*Game.tsx` trong `components/` |
| Mô hình 3D, dựng hình, âm thanh và màn chơi | `utils/` |

## Trang chủ mới

Giao diện dùng `components/LandingPage.tsx`, `components/LandingPage.css` và tranh trong `public/home/`. Nút mặt trăng đổi màu trang chủ. Các màn chơi giữ giao diện riêng. Hai phông chữ Baloo 2 và Nunito được đóng gói qua npm.

Chọn **Bài học** để đến bản đồ 7 đảo. Mỗi đảo mở bài đầu tiên chưa qua trong nhóm. Mỗi bài đạt từ 90% chính xác được tính một lần. Hoàn thành cả nhóm sẽ nhận huy chương. Chuỗi ngày tính theo ngày trên máy có ít nhất một lượt đạt, kể cả ôn tập. Trình duyệt lưu tiến độ học ở `go10ngon.lessonProgress.v1` và giao diện ở `go10ngon.homeTheme`. Những người cùng dùng một hồ sơ trình duyệt tại cùng địa chỉ sẽ dùng chung tiến độ.

## Khôi phục trên máy

Ngày 01/01/2027, thư mục components của bản Codex bị trống. Đã lấy lại 32 tệp từ bản Antigravity ngày 31/12, sau đó dựng lại trang chủ, hiệu ứng sao, phần hướng dẫn bàn tay và điều chỉnh TypingArea. Mô hình bàn tay và mã lưu tiến độ vẫn còn trong utils. Bản trong Giáo trình trẻ em 1 cũ hơn, có 13 tệp thành phần. Tám bản ZIP có trò chơi nhúng trong test dùng cùng một tệp HTML Go10Ngon.

## Ảnh lớp học và bản phát hành

Bản có album dùng đúng bốn ảnh trong public/album/ gồm thuc-hanh.jpg, lap-trinh.jpg, thiet-ke.jpg và phong-may.jpg. Git theo dõi được cả bốn tệp. Khi chạy npm run build, Vite chép ảnh vào dist/album/. Có thể phục vụ nội dung dist tại thư mục gốc hoặc đường dẫn con như /Go10Ngonv3/. Đưa riêng mã nguồn lên GitHub chưa tự tạo trang web.

Các ảnh trong public/album/ sẽ hiển thị công khai nếu đăng website hoặc đưa lên kho công khai. Chỉ đăng khi đã có sự đồng ý phù hợp. Nếu cần bản không có ảnh, bỏ cả thư mục public/album/ khỏi bản sao mã nguồn trước khi tạo bản dựng mới. Thư mục src/assets/classroom/ chỉ dùng để xem thử khi chạy npm run dev trên máy nếu thiếu album. Git bỏ qua thư mục này và public/album-local/.
