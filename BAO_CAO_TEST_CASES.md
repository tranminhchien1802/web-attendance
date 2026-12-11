# BÁO CÁO: DANH SÁCH TEST CASES

## 📊 TỔNG QUAN

**Dự án**: Hệ thống Quản lý Điểm danh và Thời khóa biểu  
**Công nghệ**: Next.js (Frontend) + Laravel (Backend)  
**Ngày tạo**: 27/11/2026

---

## 📋 THỐNG KÊ TEST CASES

| Tổng số TC | Độ ưu tiên Cao | Độ ưu tiên TB | Độ ưu tiên Thấp | **Tự động hóa** |
|------------|----------------|---------------|-----------------|-----------------|
| **20**     | 10             | 8             | 2               | **5**           |

---

## ✅ 5 TEST CASES ĐÃ CHỌN ĐỂ TỰ ĐỘNG HÓA

### **Lý do chọn tự động hóa:**
1. **Critical Path** - Chức năng quan trọng nhất (đăng nhập)
2. **Chạy lại thường xuyên** - Mỗi lần phát hành phải test
3. **Nhiều test data** - Test nhiều vai trò (student/teacher/admin)
4. **Security Testing** - Validation quan trọng cần verify liên tục

| Mã TC | Tên Test Case | REQ | Lý do tự động hóa |
|-------|---------------|-----|-------------------|
| **TC-AUTH-001** | Đăng nhập thành công với tài khoản sinh viên | FR-01 | Critical path, chạy lại mỗi lần release |
| **TC-AUTH-002** | Đăng nhập thành công với tài khoản giảng viên | FR-01 | Test routing theo vai trò |
| **TC-AUTH-003** | Đăng nhập thành công với tài khoản admin | FR-01 | Test quyền admin |
| **TC-AUTH-004** | Đăng nhập thất bại với email sai | FR-01 | Test security validation |
| **TC-AUTH-005** | Đăng nhập thất bại với mật khẩu sai | FR-01 | Test security critical |

---

## 📂 CÁC CHỨC NĂNG ĐƯỢC KIỂM THỬ

### **1. Authentication (10 TCs)**
- Đăng nhập với 3 vai trò: Student, Teacher, Admin
- Đăng nhập thất bại: Email sai, Password sai, Tài khoản bị vô hiệu hóa
- Hiển thị/ẩn mật khẩu
- Demo accounts
- Đăng xuất
- Đổi mật khẩu

### **2. Sinh viên (4 TCs)**
- Xem lịch học tuần
- Xem lịch sử điểm danh
- Quét QR điểm danh
- Xem thông báo chung

### **3. Giảng viên (4 TCs)**
- Xem danh sách lớp phụ trách
- Tìm kiếm và filter lớp học
- Mở QR điểm danh
- Lưu điểm danh thủ công

### **4. Admin (2 TCs)**
- Tạo người dùng mới
- Tạo lớp học phần và phân công giảng viên

---

## 🎯 PHÂN LOẠI THEO ĐỘ ƯU TIÊN

### **Cao (10 TCs)**
Authentication core, Security validation, Critical features

### **Trung bình (8 TCs)**
Chức năng nghiệp vụ: Xem lịch, điểm danh, quản lý lớp

### **Thấp (2 TCs)**
UI/UX: Toggle password, Demo buttons

---

## 📁 FILES ĐÃ TẠO

1. ✅ **DANH_SACH_TEST_CASES.csv** - File Excel với 20 test cases đầy đủ
2. ✅ **BAO_CAO_TEST_CASES.md** - Báo cáo tóm tắt này

---

## 🚀 BƯỚC TIẾP THEO

### **Cho môn Kiểm thử:**

#### **1. Setup Playwright (Tuần 12)**
```bash
cd fe
npm install -D @playwright/test
npx playwright install
```

#### **2. Viết 5 test scripts tự động (Tuần 12)**
- Tạo thư mục `fe/tests/`
- Viết Page Objects
- Implement 5 test cases đã chọn

#### **3. Chạy test và chụp ảnh (Tuần 12)**
```bash
npx playwright test
npx playwright show-report
```

#### **4. Cấu hình GitHub Actions (Bonus - cộng điểm)**
- Tạo file `.github/workflows/test.yml`
- Chạy test tự động mỗi khi push code

#### **5. Báo cáo Chương 8 (Tuần 13)**
Nội dung cần có:
- Công cụ đã chọn: **Playwright**
- Lý do chọn: Nhanh, hiện đại, hỗ trợ nhiều browser
- Danh sách 5 test cases (Mã TC, REQ)
- Ảnh kết quả chạy test
- Ảnh GitHub Actions (nếu có)

---

## 📌 LƯU Ý

- **20 test cases** này bao phủ toàn bộ chức năng chính của hệ thống
- **5 test cases tự động hóa** tập trung vào authentication (critical path)
- File CSV có thể mở bằng Excel hoặc import vào Google Sheets
- Cột "Tự động hóa" đánh dấu **CÓ** cho 5 test cases đã chọn

---

**Tạo bởi**: Kiro AI  
**Ngày**: 27/11/2026
