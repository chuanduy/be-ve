# Bé Vẽ (PWA)

Ứng dụng web tô màu/vẽ đơn giản cho bé 4 tuổi, chạy trên iPhone qua Safari. Không cần macOS/Xcode.

## Tính năng

- Vẽ tự do bằng ngón tay (HTML Canvas)
- 8 tranh mẫu cơ bản: Ngôi sao, Trái tim, Mặt trời, Bông hoa, Ngôi nhà, Quả táo, Con cá, Xe ô tô
- Bút / Tẩy / 8 màu / 3 cỡ nét
- Hoàn tác / Làm lại / Xóa hết (có xác nhận)
- Lưu/chia sẻ ảnh (khóa phụ huynh giữ 3 giây)
- PWA: có thể "Thêm vào MH chính" và dùng offline sau lần tải đầu

## Chạy trên Windows để test trên iPhone (cùng Wi-Fi)

> Cần một máy chủ tĩnh đơn giản. Chọn 1 cách:

### Cách 1: VS Code Live Server
1. Mở thư mục `BeVe-PWA` trong VS Code.
2. Cài extension **Live Server**.
3. Chuột phải `index.html` > **Open with Live Server**.
4. Lấy IP máy Windows (`ipconfig`, ví dụ `192.168.1.10`) và mở trên iPhone: `http://192.168.1.10:5500`.

### Cách 2: Node
```bash
npx serve .
```
Mở URL được in ra trên iPhone cùng mạng.

### Cách 3: Python (nếu có)
```bash
python -m http.server 8000
```
Mở `http://<IP-may-windows>:8000` trên iPhone.

## Thêm vào màn hình chính iPhone

1. Mở app trong **Safari**.
2. Nhấn nút **Share**.
3. Chọn **Add to Home Screen / Thêm vào MH chính**.
4. Mở lại từ icon "Bé Vẽ".

## Deploy miễn phí (không cần mua domain)

### GitHub Pages
1. Tạo repo GitHub mới, đẩy toàn bộ thư mục `BeVe-PWA` lên.
2. Vào **Settings > Pages**.
3. Source: `Deploy from a branch`, chọn branch `main`, folder `/ (root)`.
4. GitHub sẽ cấp link dạng `https://<ten>.github.io/<repo>/`.

### Netlify
1. Kéo thả thư mục `BeVe-PWA` vào Netlify Drop.
2. Nhận link miễn phí dạng `https://random-name.netlify.app`.

## Ghi chú

- Lưu ảnh trên iPhone: app ưu tiên dùng hộp thoại chia sẻ của iOS để bạn chọn "Lưu hình ảnh".
- PWA trên iOS có một số giới hạn khác native app, nhưng đủ tốt cho nhu cầu bé vẽ/tô màu tại nhà.
- Bản native Swift/PencilKit cũng có trong `../BeVe` nếu sau này bạn có Mac/Xcode.
