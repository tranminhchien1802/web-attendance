# 🚀 HƯỚNG DẪN CHẠY TEST TỰ ĐỘNG

## 📋 **CÁC BƯỚC THỰC HIỆN**

### **Bước 1: Cài đặt Playwright**

Mở terminal trong thư mục `fe/` và chạy:

```bash
cd fe
npm install -D @playwright/test
npx playwright install
```

> **Lưu ý**: `npx playwright install` sẽ tải các browsers (Chromium, Firefox, Webkit) - khoảng 300MB

---

### **Bước 2: Khởi động Backend + Frontend**

**Terminal 1 - Backend (Laravel):**
```bash
cd be
php artisan serve
```

**Terminal 2 - Frontend (Next.js):**
```bash
cd fe
npm run dev
```

> **Đảm bảo**: 
> - Backend chạy ở: `http://localhost:8000`
> - Frontend chạy ở: `http://localhost:3000`

---

### **Bước 3: Chạy Test**

**Chạy tất cả test (headless mode):**
```bash
cd fe
npx playwright test
```

**Chạy test với UI mode (xem trực tiếp):**
```bash
npx playwright test --ui
```

**Chạy test và xem browser (headed mode):**
```bash
npx playwright test --headed
```

**Chạy 1 test cụ thể:**
```bash
npx playwright test auth.spec.js
```

**Chạy và mở report:**
```bash
npx playwright test
npx playwright show-report
```

---

## 📸 **CHỤP ẢNH KẾT QUẢ**

### **Cách 1: Từ HTML Report**

```bash
npx playwright test
npx playwright show-report
```

Browser sẽ mở report, chụp ảnh màn hình này:
- ✅ 5 tests PASSED (màu xanh)
- Thời gian chạy
- Chi tiết từng test

### **Cách 2: Từ Terminal**

Sau khi chạy `npx playwright test`, chụp ảnh terminal showing:
```
Running 5 tests using 3 workers

  ✓  TC-AUTH-001: Đăng nhập sinh viên thành công (3s)
  ✓  TC-AUTH-002: Đăng nhập giảng viên thành công (2s)
  ✓  TC-AUTH-003: Đăng nhập admin thành công (2s)
  ✓  TC-AUTH-004: Đăng nhập thất bại với email sai (1s)
  ✓  TC-AUTH-005: Đăng nhập thất bại với mật khẩu sai (1s)

  5 passed (9s)
```

---

## 🐛 **XỬ LÝ LỖI THƯỜNG GẶP**

### **Lỗi 1: "baseURL not set"**
**Nguyên nhân**: Frontend chưa chạy

**Giải pháp**:
```bash
cd fe
npm run dev
```

### **Lỗi 2: Test timeout**
**Nguyên nhân**: Backend chưa chạy hoặc chậm

**Giải pháp**:
- Kiểm tra Laravel đang chạy: `http://localhost:8000`
- Kiểm tra database đã seed dữ liệu

### **Lỗi 3: "Executable doesn't exist"**
**Nguyên nhân**: Chưa cài browsers

**Giải pháp**:
```bash
npx playwright install
```

---

## 📂 **CẤU TRÚC FILES**

```
fe/
├── tests/
│   ├── pages/
│   │   └── LoginPage.js        # Page Object Model
│   └── auth.spec.js             # 5 test cases
├── playwright.config.js         # Cấu hình Playwright
├── playwright-report/           # HTML report (auto generate)
└── test-results/                # Screenshots khi fail
```

---

## ✅ **CHECKLIST TRƯỚC KHI CHẠY TEST**

- [ ] Backend đã chạy: `http://localhost:8000`
- [ ] Frontend đã chạy: `http://localhost:3000`
- [ ] Database có 3 tài khoản demo:
  - `student@hcmute.edu.vn / 123456`
  - `teacher@hcmute.edu.vn / 123456`
  - `admin@hcmute.edu.vn / 123456`
- [ ] Playwright đã cài đặt: `npx playwright --version`

---

## 🎯 **KẾT QUẢ MONG ĐỢI**

Sau khi chạy test thành công, bạn sẽ có:

1. ✅ **5 tests PASSED** trong terminal
2. ✅ **HTML Report** đẹp mắt (mở bằng `npx playwright show-report`)
3. ✅ **Screenshots** (nếu có test fail - để debug)

---

## 📸 **ẢNH CẦN CHỤP CHO BÁO CÁO**

1. **Ảnh Terminal**: Hiển thị 5/5 tests passed
2. **Ảnh HTML Report**: Dashboard tổng quan
3. **Ảnh chi tiết 1 test**: Click vào TC-AUTH-001 xem steps
4. **(Bonus)** Ảnh GitHub Actions: Nếu đã setup CI/CD

Lưu tất cả ảnh vào thư mục `screenshots/` để đưa vào báo cáo!

---

## 🎓 **LƯU Ý KHI BẢO VỆ**

Khi demo 5 phút, chạy lệnh này để thầy/cô thấy:

```bash
npx playwright test --headed --workers=1
```

- `--headed`: Hiển thị browser (không ẩn)
- `--workers=1`: Chạy tuần tự (dễ nhìn hơn)

---

**Chúc bạn test thành công!** 🎉
