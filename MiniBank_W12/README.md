# MiniBank_W12: kiểm thử tự động giao diện với Playwright

Mã thực hành Tuần 12, môn Kiểm thử phần mềm (SOTE431079). Đối tượng kiểm thử là `MiniBank.html` (bản chuẩn, đúng đặc tả MiniBank_SRS_v1.0).

## Cài đặt (một lần)

```
npm install
npx playwright install
```

Lệnh thứ hai tải trình duyệt Chromium, Firefox, WebKit cho Playwright (cần mạng). Playwright yêu cầu macOS 14 trở lên trên máy Mac.

## Các lệnh hay dùng

| Lệnh | Việc |
|---|---|
| `npx playwright test` | Chạy mọi test trong thư mục `tests` |
| `npx playwright test login` | Chỉ chạy các file có chữ `login` trong tên |
| `npx playwright test --headed` | Chạy và hiện trình duyệt |
| `npx playwright test --ui` | Chế độ UI: chạy, xem từng bước |
| `npx playwright show-report` | Mở báo cáo HTML của lần chạy gần nhất |
| `npx playwright show-trace <đường dẫn trace.zip>` | Mở trace của một test trượt |
| `npx playwright codegen <địa chỉ MiniBank.html>` | Ghi thao tác thành code |

Địa chỉ cho codegen: mở `MiniBank.html` bằng trình duyệt, chép địa chỉ trên thanh địa chỉ (bắt đầu bằng `file://`).

## Cấu trúc

| Thư mục, file | Nội dung |
|---|---|
| `MiniBank.html` | Ứng dụng cần kiểm thử, chạy ngay bằng trình duyệt, không cần máy chủ |
| `playwright.config.js` | baseURL trỏ tới MiniBank.html; giữ trace và ảnh chụp khi test trượt |
| `tests/example.spec.js` | Test mẫu TC-LG-01 (giống slide "Anatomy of a Playwright test") |
| `pages/LoginPage.js` | Page Object mẫu cho màn hình Login |
| `cypress.config.js` | Cấu hình cho Bài 5 (Cypress) |

Mỗi test chạy trong một trình duyệt mới nên luôn bắt đầu từ dữ liệu Phụ lục B của đặc tả; không cần bấm "Reset test data".
