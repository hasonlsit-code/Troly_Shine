# Shinne — Trợ Lý Ảo Cá Nhân Của Anh Shin

Ứng dụng **PWA (Progressive Web App)** chạy độc lập có icon riêng trên **Windows/Mac, iPhone và Android**, được cá nhân hóa sâu cho **Hà Thái Sơn (anh Shin)** với phong cách ấm áp, ngắn gọn, súc tích như một người em đồng hành.

## Tính năng nổi bật

- **Chat AI linh hoạt đa nhà cung cấp:** Hỗ trợ cả **Google Gemini** (có gói API Key miễn phí từ Google AI Studio) và **OpenAI (GPT-4.1 / GPT-4o)** — chuyển đổi model & nhập API Key trực tiếp trong phần **Cài đặt**.
- **Voice Chat 2 chiều rảnh tay (Voice Call):** Nghe tiếng Việt tự nhiên, tự động trả lời bằng giọng nói (hỗ trợ giọng trình duyệt miễn phí tức thì, OpenAI AI Voice & Gemini AI Voice), có chế độ nghe tiếp liên tục và chạm để ngắt lời.
- **Hồ sơ bản thân & Trí nhớ dài hạn:** Có sẵn **thanh ghi văn bản lớn** để anh Shin tự do mô tả/cập nhật bản thân, lịch làm việc (`7h30` đi làm, `9h–17h` T2–T6, sáng T7 `9h–12h`), cùng bộ nhớ dài hạn tự động học thêm qua mỗi cuộc trò chuyện.
- **Tra cứu thông tin thời gian thực:** Tích hợp Google Search grounding (Gemini) và tìm kiếm web live (OpenAI) kèm nguồn dẫn rõ ràng.
- **Điểm tin sáng cá nhân hóa (Daily Briefing):** Quét tin nóng về **Model AI mới**, **Gói Free & AI đang Sale**, **AI hỗ trợ Edit Video**, và **AI Skills / UI-UX Dev** — kèm nút **Nghe điểm tin** bằng giọng nói trên đường đi làm.
- **Việc cần làm & Ghi chú nhanh:** Tự động thêm việc/ghi chú khi anh nhắn trong chat và hỗ trợ sắp xếp lịch thông minh.
- **Sao lưu & đồng bộ JSON:** Xuất/nhập file `.json` để chuyển dữ liệu giữa PC và điện thoại dễ dàng.

## Cách khởi chạy nhanh trên máy tính

1. Cài dependencies (nếu chưa cài):
   ```powershell
   npm.cmd install
   ```
2. Chạy ứng dụng bằng 1 cú đúp chuột vào file **`Mo-TroLy-Shinne.bat`** (hoặc chạy lệnh):
   ```powershell
   npm.cmd run dev
   ```
3. Mở trình duyệt tại `http://localhost:3000`.
4. Vào mục **Cài đặt AI**, lấy **Google Gemini API Key miễn phí** tại https://aistudio.google.com/apikey (hoặc dán OpenAI Key) rồi dán vào là dùng được ngay.

## Đưa lên mạng để cài làm App trên iPhone / Android (khuyên dùng)

Để dùng **Voice Chat (Microphone)** và **cài PWA ra màn hình chính điện thoại** ở bất cứ đâu (cần HTTPS):
1. Đẩy thư mục dự án lên GitHub và bấm **Import** trên [Vercel](https://vercel.com) (miễn phí).
2. *(Tùy chọn)* Thêm `GEMINI_API_KEY` hoặc `OPENAI_API_KEY` trong Environment Variables của Vercel (hoặc nhập thẳng trong mục Cài đặt trên app).
3. Mở link `.vercel.app` trên:
   - **Windows / Mac (Chrome/Edge):** Bấm biểu tượng **Cài đặt ứng dụng** trên thanh địa chỉ để ghim thành app độc lập.
   - **iPhone (Safari):** Bấm **Chia sẻ (Share)** → **Thêm vào màn hình chính (Add to Home Screen)**.
   - **Android (Chrome):** Bấm menu **⋮** → **Cài đặt ứng dụng**.
