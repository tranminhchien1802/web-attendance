# Chạy lại bài thực hành Tuần 13

## MiniBank

Giải nén `MiniBank_W13.zip`, cài Newman bằng `npm ci` trong thư mục vừa giải nén và khởi động `node server.js`. Các lệnh dưới đây chạy từ thư mục gốc của repo với MiniBank ở cổng 3000 mặc định. Chạy lần lượt A, B, C vì mỗi collection đặt lại dữ liệu.

```powershell
node MiniBank_W13/node_modules/newman/bin/newman.js run postman/MiniBank_W13.A.postman_collection.json
node MiniBank_W13/node_modules/newman/bin/newman.js run postman/MiniBank_W13.B.postman_collection.json
node MiniBank_W13/node_modules/newman/bin/newman.js run postman/MiniBank_W13.C.postman_collection.json
k6 run k6/minibank-smoke.js
k6 run --vus 1 --iterations 5 k6/load.js
k6 run --stage 20s:10,1m:10,10s:0 k6/load.js
k6 run k6/load.js
```

Newman A giữ các assertion trạng thái và kiểu dữ liệu theo đặc tả. Các kết quả đỏ trong bản MiniBank của đề được ghi trong phiếu. k6 kiểm tra Draft, OTP và Receipt để đo toàn bộ hành trình. Dùng `--env-var baseUrl=http://127.0.0.1:3913/api` trong Newman và `$env:BASE_URL='http://127.0.0.1:3913/api'` trong k6 nếu khởi động MiniBank ở cổng 3913.

## API đồ án

Chuẩn bị cơ sở dữ liệu cục bộ riêng và chạy migration, seed bằng `php artisan migrate --seed` trong `be`. Chạy Laravel bằng `php artisan serve --host=127.0.0.1 --port=3001`. Smoke ghi điểm danh giả cho năm buổi của lớp WEB-01 và đóng các phiên QR trong teardown. Bắt đầu với dữ liệu demo mới khi cần chạy lại nguyên kịch bản.

```powershell
node MiniBank_W13/node_modules/newman/bin/newman.js run postman/Attendance_W13.postman_collection.json
$env:BASE_URL='http://127.0.0.1:3001/api'
k6 run k6/attendance.js
k6 run -e PROFILE=portal-load k6/attendance.js
```
