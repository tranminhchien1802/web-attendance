# HCMUTE Portal API

Backend Laravel 13 + MySQL cho HCMUTE Student Portal (frontend Next.js tại `../fe`).

## Yêu cầu
- PHP 8.3+ (đã cài PHP 8.4.27)
- Composer 2.x
- MySQL 9.4 (service `MySQL94`)

## Cài đặt

```bash
composer install
copy .env.example .env
php artisan key:generate
```

Cập nhật `DB_PASSWORD` trong `.env`, sau đó tạo database và chạy migration:

```sql
CREATE DATABASE attendance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```bash
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=3001
```

API chạy ở `http://127.0.0.1:3001/api`. Next.js chuyển tiếp `/api` đến Laravel. Khi hai dịch vụ chạy ở các máy khác nhau, đặt `API_BACKEND_URL` khi build hoặc chạy Next.js ở chế độ dev thành địa chỉ Laravel mà máy chủ Next.js truy cập được.

Với database local đã có tài khoản mẫu, chạy `php artisan migrate` rồi `php artisan db:seed --class=PortalDemoSeeder` để bổ sung lớp, sinh viên trong lớp và lịch mẫu. Seeder lớp bỏ qua mã lớp đã tồn tại.

Để chạy thử với quy mô 10 khoa, 60 giảng viên, 1.200 sinh viên và 60 lớp (30–60 sinh viên/lớp), chạy thêm:

```bash
php artisan db:seed --class=CampusScaleSeeder
```

Seeder này dùng dữ liệu mô phỏng và chỉ chạy ở môi trường `local` hoặc `testing`. Chạy lại giữ các bản ghi đã có và bổ sung các bản ghi mẫu còn thiếu. Hai tài khoản giảng viên mẫu vẫn dùng mật khẩu trong bảng bên dưới: `teacher@hcmute.edu.vn` phụ trách `WEB-01` (30 sinh viên), `teacher2@hcmute.edu.vn` phụ trách `ATTT-01` (60 sinh viên). Tài khoản được sinh thêm dùng email thuộc `campus.example.test` và không có mật khẩu mẫu công khai.

## Tài khoản mẫu

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Sinh viên | `student@hcmute.edu.vn` | `123456` |
| Giảng viên | `teacher@hcmute.edu.vn` | `123456` |
| Admin | `admin@hcmute.edu.vn` | `123456` |

## API

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| POST | `/api/login` | Đăng nhập bằng email hoặc mã định danh, trả về Sanctum token |
| GET | `/api/me` | Thông tin người dùng hiện tại |
| POST | `/api/logout` | Đăng xuất, thu hồi token |
| GET | `/api/admin/users` | Danh sách người dùng (admin) |
| POST | `/api/admin/users` | Tạo tài khoản (admin) |
| PUT | `/api/admin/users/{id}` | Sửa tài khoản (admin) |
| DELETE | `/api/admin/users/{id}` | Xóa tài khoản chưa gắn với dữ liệu học phần (admin) |
| GET | `/api/portal` | Lớp, lịch, chuyên cần và điểm theo quyền của tài khoản |
| PATCH | `/api/portal/lessons/{lesson}/attendance` | Lưu thay đổi điểm danh thủ công và số tiết |
| POST, DELETE | `/api/portal/lessons/{lesson}/qr` | Mở, tạo lại hoặc đóng phiên QR |
| POST | `/api/portal/attendance/check-in` | Sinh viên điểm danh bằng mã QR |
| POST | `/api/portal/journals` | Ghi nhật ký theo buổi học |
| PATCH, DELETE | `/api/portal/journals/{id}` | Sửa hoặc xóa nhật ký |
| PATCH | `/api/portal/classes/{classCode}/grades/{studentCode}` | Lưu điểm quá trình hoặc điểm thi |
| PATCH | `/api/portal/classes/{classCode}/attendance-settings` | Lưu ngưỡng cảnh báo chuyên cần |

API admin nhận `user_code`, `name`, `email`, `password`, `gender` và `role` (`student`, `lecturer` hoặc `admin`). Dữ liệu tài khoản trả về trong `data` với các trường như `userCode`, `fullName` và vai trò `teacher` cho giảng viên.

Giảng viên ghi dữ liệu cho lớp phụ trách. Sinh viên đọc kết quả của chính mình và phải thuộc lớp của phiên QR để điểm danh. Lịch sử từ bản demo lưu trong trình duyệt cũ vẫn ở thiết bị đó. Dữ liệu đi qua API được lưu vào database.

Các endpoint cần xác thực dùng header:

```
Authorization: Bearer <token>
```

## Kiểm thử

```bash
php artisan test
php vendor/bin/pint --test
```
