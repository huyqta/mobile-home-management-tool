# Nhà Của Tôi

Ứng dụng quản lý nhà cửa cho Android và iOS (Expo / React Native). Chạy offline, dữ liệu lưu trên máy.

## Chạy thử trên điện thoại

1. Cài Node.js 22 trở lên trên máy tính, và app **Expo Go** trên điện thoại.
2. Trong thư mục này: `npm install` rồi `npx expo start`.
3. Quét mã QR (Android: trong Expo Go; iOS: bằng Camera). Máy tính và điện thoại cùng mạng Wi-Fi.

Nếu Expo Go báo không tương thích phiên bản SDK, dùng bản build riêng bên dưới.

## Tải APK để cài thử

Mỗi lần đẩy mã lên nhánh `main`, GitHub Actions (`.github/workflows/android-apk.yml`) tự build APK
và đăng ở mục **Releases**. Mở trang Releases trên điện thoại Android, tải file `.apk` rồi cài.
APK này ký bằng khóa debug: chỉ để thử, không dùng để phát hành lên Google Play.

## Build bằng EAS (tùy chọn)

Mã ứng dụng là `com.huyqta.homecare` (sửa trong `app.json` nếu muốn).

    npx eas-cli@latest build -p android --profile preview   # ra file APK
    npx eas-cli@latest build -p ios                          # cần tài khoản Apple Developer

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/lib/calc.js` | Mọi công thức (tiền điện, sơn, gạch, kích thước...) |
| `src/lib/data.js` | Cấu trúc dữ liệu, đơn giá mặc định |
| `src/lib/store.js` | Lưu/đọc dữ liệu trên máy (AsyncStorage) |
| `src/app/` | Màn hình (mỗi file là một route của Expo Router) |
| `test/` | Kiểm thử công thức: `npm test` |

## Giả định khi tính

- Giá điện: 5 bậc từ 01/11/2026, VAT 8% (sửa được trong app).
- Giá nước: **số ví dụ** 10.000 đ/m³ + 15% phụ phí, hãy sửa theo hóa đơn.
- Mỗi lần ghi chỉ số là một kỳ hóa đơn khoảng 1 tháng.
- Kiểm tra lọt cửa không tính trường hợp nghiêng chéo món đồ.
- Keo dán gạch ~5 kg/m², bột trét ~1 kg/m²: định mức thô.
