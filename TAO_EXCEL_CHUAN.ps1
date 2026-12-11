# Script tạo file Excel Test Cases CHUẨN theo tiêu chuẩn Kiểm thử phần mềm
# Dự án: Hệ thống Điểm danh

# Import module Excel
Add-Type -AssemblyName Microsoft.Office.Interop.Excel

# Tạo Excel application
$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false

# Tạo workbook mới
$workbook = $excel.Workbooks.Add()
$worksheet = $workbook.Worksheets.Item(1)
$worksheet.Name = "Test Cases"

# ============================================
# HEADER - CÁC CỘT CHUẨN
# ============================================
$headers = @(
    "STT",
    "Mã TC", 
    "Tên Test Case",
    "Mô tả",
    "REQ ID",
    "Tiền điều kiện (Pre-condition)",
    "Các bước thực hiện (Steps)",
    "Test Data",
    "Kết quả mong đợi (Expected Result)",
    "Kết quả thực tế (Actual Result)",
    "Trạng thái (Status)",
    "Độ ưu tiên (Priority)",
    "Loại kiểm thử (Test Type)",
    "Tự động hóa? (Automation)",
    "Người thực hiện (Assignee)",
    "Ghi chú (Notes)"
)

# Set headers
for ($i = 0; $i -lt $headers.Length; $i++) {
    $worksheet.Cells.Item(1, $i + 1) = $headers[$i]
    $worksheet.Cells.Item(1, $i + 1).Font.Bold = $true
    $worksheet.Cells.Item(1, $i + 1).Interior.Color = 49407  # Màu xanh dương
    $worksheet.Cells.Item(1, $i + 1).Font.Color = 16777215  # Màu trắng
}

# ============================================
# DỮ LIỆU TEST CASES - 30 TEST CASES ĐẦY ĐỦ
# ============================================
$testCases = @(
    # ========== MODULE 1: AUTHENTICATION (10 TCs) ==========
    @{
        STT = 1
        Ma = "TC-AUTH-001"
        Ten = "Đăng nhập thành công với tài khoản sinh viên"
        MoTa = "Kiểm tra đăng nhập hệ thống với tài khoản sinh viên hợp lệ"
        REQ = "FR-01"
        PreCondition = "1. Hệ thống đã khởi động`n2. Database có tài khoản SV: student@tdtu.edu.vn / password123"
        Steps = "1. Truy cập trang đăng nhập http://localhost:3000`n2. Nhập Email: student@tdtu.edu.vn`n3. Nhập Password: password123`n4. Click nút 'Đăng nhập'`n5. Chờ redirect"
        TestData = "Email: student@tdtu.edu.vn`nPassword: password123`nRole: student"
        Expected = "1. Đăng nhập thành công`n2. Redirect về /student/schedule`n3. Hiển thị header với tên sinh viên`n4. Token được lưu vào localStorage"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional, Security"
        Automation = "CÓ"
        Assignee = "QA Team"
        Notes = "Critical path - Test đầu tiên phải chạy"
    },
    @{
        STT = 2
        Ma = "TC-AUTH-002"
        Ten = "Đăng nhập thành công với tài khoản giảng viên"
        MoTa = "Kiểm tra đăng nhập hệ thống với tài khoản giảng viên hợp lệ"
        REQ = "FR-01"
        PreCondition = "1. Hệ thống đã khởi động`n2. Database có tài khoản GV: teacher@tdtu.edu.vn / password123"
        Steps = "1. Truy cập trang đăng nhập`n2. Nhập Email: teacher@tdtu.edu.vn`n3. Nhập Password: password123`n4. Click 'Đăng nhập'`n5. Kiểm tra redirect"
        TestData = "Email: teacher@tdtu.edu.vn`nPassword: password123`nRole: teacher"
        Expected = "1. Đăng nhập thành công`n2. Redirect về /teacher/classes`n3. Hiển thị danh sách lớp phụ trách`n4. Token được lưu"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "CÓ"
        Assignee = "QA Team"
        Notes = "Test routing theo vai trò"
    },
    @{
        STT = 3
        Ma = "TC-AUTH-003"
        Ten = "Đăng nhập thành công với tài khoản admin"
        MoTa = "Kiểm tra đăng nhập hệ thống với tài khoản admin"
        REQ = "FR-01"
        PreCondition = "Database có tài khoản admin: admin@tdtu.edu.vn / password123"
        Steps = "1. Truy cập trang đăng nhập`n2. Nhập Email: admin@tdtu.edu.vn`n3. Nhập Password: password123`n4. Click 'Đăng nhập'`n5. Verify admin panel"
        TestData = "Email: admin@tdtu.edu.vn`nPassword: password123`nRole: admin"
        Expected = "1. Đăng nhập thành công`n2. Redirect về /admin/dashboard`n3. Hiển thị menu quản trị`n4. Có quyền tạo user/class"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional, Security"
        Automation = "CÓ"
        Assignee = "QA Team"
        Notes = "Test phân quyền admin"
    },
    @{
        STT = 4
        Ma = "TC-AUTH-004"
        Ten = "Đăng nhập thất bại với email không tồn tại"
        MoTa = "Kiểm tra validation khi nhập email không tồn tại trong hệ thống"
        REQ = "FR-01, NFR-02"
        PreCondition = "Email wrong@email.com không tồn tại trong database"
        Steps = "1. Truy cập trang đăng nhập`n2. Nhập Email: wrong@email.com`n3. Nhập Password: anypassword`n4. Click 'Đăng nhập'`n5. Kiểm tra error message"
        TestData = "Email: wrong@email.com`nPassword: anypassword"
        Expected = "1. Hiển thị lỗi: 'Email hoặc mật khẩu không đúng'`n2. Không redirect`n3. Form vẫn giữ email đã nhập`n4. Password field bị clear"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Negative Testing, Security"
        Automation = "CÓ"
        Assignee = "QA Team"
        Notes = "Security critical - Không được lộ thông tin user tồn tại hay không"
    },
    @{
        STT = 5
        Ma = "TC-AUTH-005"
        Ten = "Đăng nhập thất bại với mật khẩu sai"
        MoTa = "Kiểm tra validation khi nhập mật khẩu sai"
        REQ = "FR-01, NFR-02"
        PreCondition = "Database có user student@tdtu.edu.vn với password đúng là password123"
        Steps = "1. Truy cập trang đăng nhập`n2. Nhập Email: student@tdtu.edu.vn`n3. Nhập Password: wrongpassword`n4. Click 'Đăng nhập'`n5. Verify error"
        TestData = "Email: student@tdtu.edu.vn`nPassword: wrongpassword (SAI)"
        Expected = "1. Hiển thị lỗi: 'Email hoặc mật khẩu không đúng'`n2. Không redirect`n3. Password field bị clear`n4. Focus vào password field"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Negative Testing, Security"
        Automation = "CÓ"
        Assignee = "QA Team"
        Notes = "Test brute-force protection"
    },
    @{
        STT = 6
        Ma = "TC-AUTH-006"
        Ten = "Đăng nhập thất bại với tài khoản bị khóa"
        MoTa = "Kiểm tra không cho phép đăng nhập khi tài khoản bị vô hiệu hóa"
        REQ = "FR-01, NFR-02"
        PreCondition = "Database có user blocked@tdtu.edu.vn với is_active = false"
        Steps = "1. Truy cập trang đăng nhập`n2. Nhập Email: blocked@tdtu.edu.vn`n3. Nhập Password: password123`n4. Click 'Đăng nhập'"
        TestData = "Email: blocked@tdtu.edu.vn`nPassword: password123`nis_active: false"
        Expected = "1. Hiển thị lỗi: 'Tài khoản đã bị vô hiệu hóa'`n2. Không được đăng nhập`n3. Không tạo token"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Security"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Test account status"
    },
    @{
        STT = 7
        Ma = "TC-AUTH-007"
        Ten = "Hiển thị/ẩn mật khẩu khi click icon mắt"
        MoTa = "Kiểm tra chức năng toggle hiển thị mật khẩu"
        REQ = "FR-01"
        PreCondition = "Đang ở trang đăng nhập"
        Steps = "1. Nhập password vào ô password`n2. Verify type='password' (ẩn)`n3. Click icon mắt`n4. Verify type='text' (hiện)`n5. Click lại icon mắt`n6. Verify type='password' (ẩn)"
        TestData = "Password: test123"
        Expected = "1. Lúc đầu password bị ẩn (•••)`n2. Click icon → password hiển thị rõ`n3. Click lại → password bị ẩn"
        Actual = ""
        Status = "Not Run"
        Priority = "Low"
        Type = "UI/UX"
        Automation = "CÓ"
        Assignee = "QA Team"
        Notes = "Frontend testing"
    },
    @{
        STT = 8
        Ma = "TC-AUTH-008"
        Ten = "Demo accounts dropdown hiển thị đúng"
        MoTa = "Kiểm tra danh sách tài khoản demo"
        REQ = "FR-01"
        PreCondition = "Đang ở trang đăng nhập"
        Steps = "1. Tìm section 'Demo Accounts'`n2. Verify có 3 vai trò: Student, Teacher, Admin`n3. Verify mỗi vai trò có email và password`n4. Verify button 'Use This Account'"
        TestData = "N/A"
        Expected = "Hiển thị 3 tài khoản demo:`n- Student: student@tdtu.edu.vn`n- Teacher: teacher@tdtu.edu.vn`n- Admin: admin@tdtu.edu.vn"
        Actual = ""
        Status = "Not Run"
        Priority = "Low"
        Type = "UI"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Tiện lợi cho demo"
    },
    @{
        STT = 9
        Ma = "TC-AUTH-009"
        Ten = "Click 'Use This Account' tự động điền form"
        MoTa = "Kiểm tra chức năng auto-fill từ demo accounts"
        REQ = "FR-01"
        PreCondition = "Đang ở trang đăng nhập, form đang trống"
        Steps = "1. Click button 'Use This Account' của Student`n2. Verify email field = student@tdtu.edu.vn`n3. Verify password field = password123"
        TestData = "Demo account: Student"
        Expected = "Form được tự động điền:`n- Email: student@tdtu.edu.vn`n- Password: password123"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "UI/UX"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Giảm thời gian test thủ công"
    },
    @{
        STT = 10
        Ma = "TC-AUTH-010"
        Ten = "Đăng xuất thành công"
        MoTa = "Kiểm tra chức năng đăng xuất và xóa session"
        REQ = "FR-01"
        PreCondition = "Đã đăng nhập với tài khoản bất kỳ"
        Steps = "1. Click avatar/icon user trên header`n2. Click 'Đăng xuất'`n3. Verify redirect về /login`n4. Verify localStorage.token = null`n5. Thử truy cập /student/schedule (phải redirect về login)"
        TestData = "User đã login: student@tdtu.edu.vn"
        Expected = "1. Session bị xóa`n2. Token bị xóa khỏi localStorage`n3. Redirect về /login`n4. Không thể access protected routes"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Security"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Phải test trên cả 3 vai trò"
    },

    # ========== MODULE 2: SINH VIÊN (8 TCs) ==========
    @{
        STT = 11
        Ma = "TC-STU-001"
        Ten = "Xem lịch học tuần hiện tại"
        MoTa = "Kiểm tra hiển thị thời khóa biểu tuần của sinh viên"
        REQ = "FR-02"
        PreCondition = "Đã đăng nhập với tài khoản sinh viên, Database có lịch học"
        Steps = "1. Đăng nhập student@tdtu.edu.vn`n2. Truy cập /student/schedule`n3. Verify hiển thị lịch dạng calendar`n4. Kiểm tra có các môn học đúng thứ, tiết"
        TestData = "Student: Nguyễn Văn A`nClass: WEB-01, MATH-02"
        Expected = "1. Hiển thị calendar 7 ngày`n2. Mỗi môn học có: Mã môn, Tên môn, Giờ học, Phòng học`n3. Các môn sắp xếp theo thứ tự thời gian"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Kiểm tra cả desktop và mobile"
    },
    @{
        STT = 12
        Ma = "TC-STU-002"
        Ten = "Chuyển tuần trước/sau trong lịch học"
        MoTa = "Kiểm tra navigation giữa các tuần"
        REQ = "FR-02"
        PreCondition = "Đang ở trang /student/schedule"
        Steps = "1. Click nút 'Tuần sau' (→)`n2. Verify hiển thị lịch tuần sau`n3. Click nút 'Tuần trước' (←)`n4. Verify hiển thị lịch tuần trước"
        TestData = "Current week: 12-18/01/2027"
        Expected = "1. Click → hiển thị tuần 19-25/01/2027`n2. Click ← hiển thị tuần 05-11/01/2027`n3. Header cập nhật đúng"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "UI/UX"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Test responsive"
    },
    @{
        STT = 13
        Ma = "TC-STU-003"
        Ten = "Xem lịch sử điểm danh"
        MoTa = "Kiểm tra danh sách các buổi học đã điểm danh"
        REQ = "FR-03"
        PreCondition = "Sinh viên đã có ít nhất 5 buổi học với trạng thái điểm danh khác nhau"
        Steps = "1. Đăng nhập student@tdtu.edu.vn`n2. Truy cập /student/attendance`n3. Verify hiển thị table lịch sử`n4. Kiểm tra các cột: Môn học, Ngày, Tiết, Trạng thái"
        TestData = "Student có 10 buổi học: 7 Present, 2 Absent, 1 Late"
        Expected = "1. Hiển thị table với đầy đủ thông tin`n2. Trạng thái có màu: Có mặt (xanh), Vắng (đỏ), Muộn (vàng)`n3. Sắp xếp theo ngày giảm dần"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Phải có ít nhất 3 loại trạng thái"
    },
    @{
        STT = 14
        Ma = "TC-STU-004"
        Ten = "Filter lịch sử theo môn học"
        MoTa = "Kiểm tra lọc lịch sử điểm danh theo môn"
        REQ = "FR-03"
        PreCondition = "Đang ở trang /student/attendance, sinh viên học nhiều môn"
        Steps = "1. Click dropdown 'Chọn môn học'`n2. Chọn 'Software Testing'`n3. Verify chỉ hiển thị lịch sử của môn Software Testing`n4. Chọn 'Tất cả môn học'`n5. Verify hiển thị lại toàn bộ"
        TestData = "Student học: Software Testing, Web Dev, Math"
        Expected = "1. Dropdown hiển thị danh sách môn`n2. Filter hoạt động đúng`n3. Số lượng record thay đổi"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Test với > 10 môn học"
    },
    @{
        STT = 15
        Ma = "TC-STU-005"
        Ten = "Quét QR code điểm danh thành công"
        MoTa = "Kiểm tra chức năng điểm danh bằng QR code"
        REQ = "FR-04"
        PreCondition = "1. Giảng viên đã mở QR điểm danh cho buổi học hiện tại`n2. Sinh viên có mặt trong lớp"
        Steps = "1. Truy cập /student/schedule`n2. Click 'Quét QR' ở môn học hiện tại`n3. Camera mở ra`n4. Quét QR code từ màn hình giảng viên`n5. Verify thông báo thành công"
        TestData = "Class: WEB-01`nLesson: Buổi 5 - 15:30-17:30`nQR Active: 15:28-15:35"
        Expected = "1. Camera xin quyền truy cập`n2. Quét được QR`n3. Hiển thị toast: 'Điểm danh thành công'`n4. Trạng thái chuyển thành 'Có mặt'"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional, Integration"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Phải test trên thiết bị thật có camera"
    },
    @{
        STT = 16
        Ma = "TC-STU-006"
        Ten = "Quét QR code khi hết thời gian"
        MoTa = "Kiểm tra không cho phép điểm danh sau khi QR hết hạn"
        REQ = "FR-04, NFR-01"
        PreCondition = "QR code đã hết thời gian hiệu lực (> 5 phút)"
        Steps = "1. Giảng viên mở QR lúc 15:30`n2. Sinh viên quét QR lúc 15:36`n3. Verify hiển thị lỗi"
        TestData = "QR Start: 15:30`nQR Expiry: 15:35`nScan Time: 15:36"
        Expected = "Hiển thị lỗi: 'QR code đã hết hạn. Vui lòng liên hệ giảng viên'"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Negative Testing, Security"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Quan trọng - Tránh gian lận"
    },
    @{
        STT = 17
        Ma = "TC-STU-007"
        Ten = "Xem thông báo chung từ hệ thống"
        MoTa = "Kiểm tra danh sách thông báo"
        REQ = "FR-05"
        PreCondition = "Admin đã tạo ít nhất 3 thông báo"
        Steps = "1. Click icon chuông trên header`n2. Verify hiển thị dropdown thông báo`n3. Kiểm tra tiêu đề, nội dung, thời gian`n4. Click 1 thông báo`n5. Verify hiển thị chi tiết"
        TestData = "Có 3 thông báo:`n- Nghỉ Tết (01/02)`n- Thi giữa kỳ (15/03)`n- Deadline đăng ký (20/03)"
        Expected = "1. Dropdown hiển thị danh sách`n2. Thông báo mới nhất ở trên`n3. Badge số lượng thông báo chưa đọc`n4. Click vào → hiển thị chi tiết"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Test real-time nếu có WebSocket"
    },
    @{
        STT = 18
        Ma = "TC-STU-008"
        Ten = "Đổi mật khẩu thành công"
        MoTa = "Kiểm tra chức năng đổi mật khẩu trong Profile"
        REQ = "FR-06"
        PreCondition = "Đã đăng nhập student@tdtu.edu.vn, password hiện tại: password123"
        Steps = "1. Truy cập /profile`n2. Click 'Đổi mật khẩu'`n3. Nhập Old Password: password123`n4. Nhập New Password: newpass456`n5. Nhập Confirm: newpass456`n6. Click 'Cập nhật'`n7. Đăng xuất`n8. Đăng nhập lại với password mới"
        TestData = "Old: password123`nNew: newpass456"
        Expected = "1. Hiển thị thông báo thành công`n2. Đăng nhập lại với password mới thành công`n3. Password cũ không còn hoạt động"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Security"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Phải test cả validation password yếu"
    },

    # ========== MODULE 3: GIẢNG VIÊN (7 TCs) ==========
    @{
        STT = 19
        Ma = "TC-TEA-001"
        Ten = "Xem danh sách lớp phụ trách"
        MoTa = "Kiểm tra giảng viên xem được các lớp mình dạy"
        REQ = "FR-07"
        PreCondition = "Đã đăng nhập teacher@tdtu.edu.vn, được phân công 3 lớp"
        Steps = "1. Đăng nhập giảng viên`n2. Truy cập /teacher/classes`n3. Verify hiển thị danh sách lớp`n4. Kiểm tra thông tin: Mã lớp, Tên môn, Số SV, Lịch học"
        TestData = "Teacher phụ trách:`n- WEB-01 (40 SV)`n- WEB-02 (38 SV)`n- MOBILE-01 (35 SV)"
        Expected = "1. Hiển thị grid/list các lớp`n2. Mỗi lớp có: Mã, Tên, SV count, Schedule`n3. Button 'Xem chi tiết' hoặc 'Điểm danh'"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Critical cho giảng viên"
    },
    @{
        STT = 20
        Ma = "TC-TEA-002"
        Ten = "Tìm kiếm lớp học theo tên/mã"
        MoTa = "Kiểm tra chức năng search"
        REQ = "FR-07"
        PreCondition = "Đang ở /teacher/classes, có > 5 lớp"
        Steps = "1. Nhập 'WEB' vào search box`n2. Verify chỉ hiển thị lớp có 'WEB' trong mã hoặc tên`n3. Clear search`n4. Verify hiển thị lại tất cả"
        TestData = "Classes: WEB-01, WEB-02, MOBILE-01, DB-01"
        Expected = "Search 'WEB' → Chỉ hiển thị WEB-01, WEB-02"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Test case-insensitive"
    },
    @{
        STT = 21
        Ma = "TC-TEA-003"
        Ten = "Mở QR code điểm danh cho buổi học"
        MoTa = "Kiểm tra giảng viên tạo QR để sinh viên quét"
        REQ = "FR-08"
        PreCondition = "Đang ở chi tiết lớp WEB-01, có buổi học hôm nay"
        Steps = "1. Click 'Mở QR điểm danh'`n2. Verify hiển thị modal QR code`n3. Verify có countdown timer (5 phút)`n4. Verify QR code tự động refresh sau 30s`n5. Click 'Đóng' để tắt QR"
        TestData = "Class: WEB-01`nLesson: Buổi 5`nTime: 15:30-17:30"
        Expected = "1. Modal hiển thị QR code`n2. Countdown từ 5:00 → 0:00`n3. QR refresh mỗi 30s`n4. Sau 5 phút QR tự động đóng"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional, Security"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "QR phải có thời gian hết hạn"
    },
    @{
        STT = 22
        Ma = "TC-TEA-004"
        Ten = "Xem danh sách sinh viên đã điểm danh real-time"
        MoTa = "Kiểm tra cập nhật danh sách khi SV quét QR"
        REQ = "FR-08"
        PreCondition = "QR đang mở, có ít nhất 3 SV quét QR"
        Steps = "1. Mở QR điểm danh`n2. SV1 quét QR`n3. Verify tên SV1 xuất hiện trong danh sách`n4. SV2, SV3 quét QR`n5. Verify danh sách cập nhật real-time"
        TestData = "Class có 40 SV, 35 SV quét QR"
        Expected = "1. Danh sách cập nhật không cần refresh`n2. Hiển thị: Tên SV, MSSV, Thời gian quét`n3. Count: 35/40 đã điểm danh"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Real-time, Integration"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Cần WebSocket/Polling"
    },
    @{
        STT = 23
        Ma = "TC-TEA-005"
        Ten = "Lưu điểm danh thủ công cho sinh viên vắng"
        MoTa = "Giảng viên đánh dấu vắng cho SV không quét QR"
        REQ = "FR-09"
        PreCondition = "Đã mở QR và đóng, còn 5 SV chưa điểm danh"
        Steps = "1. Truy cập /teacher/classes/WEB-01/attendance/lesson-5`n2. Tìm SV chưa điểm danh (trạng thái trống)`n3. Click dropdown → Chọn 'Absent' hoặc 'Late'`n4. Click 'Lưu điểm danh'`n5. Verify toast thành công"
        TestData = "5 SV chưa điểm danh:`n- Nguyễn Văn B`n- Trần Thị C`n..."
        Expected = "1. Dropdown có 3 options: Present, Absent, Late`n2. Chọn Absent → màu đỏ`n3. Click Lưu → API call thành công`n4. Toast: 'Đã lưu điểm danh'"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Cho phép sửa sau khi lưu"
    },
    @{
        STT = 24
        Ma = "TC-TEA-006"
        Ten = "Xuất file Excel danh sách điểm danh"
        MoTa = "Kiểm tra export dữ liệu điểm danh"
        REQ = "FR-10"
        PreCondition = "Đang xem chi tiết điểm danh của lớp WEB-01"
        Steps = "1. Click button 'Xuất Excel'`n2. Verify file download thành công`n3. Mở file Excel`n4. Kiểm tra format: Header, Data, Footer"
        TestData = "Class: WEB-01`n40 students`n15 lessons"
        Expected = "1. File download với tên: WEB-01_Attendance_2027-01-15.xlsx`n2. Sheet 1 có:`n- Header: MSSV, Họ tên, Buổi 1-15, Tổng vắng`n- Data đầy đủ`n3. Format đẹp, có màu"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Integration"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Phải test file integrity"
    },
    @{
        STT = 25
        Ma = "TC-TEA-007"
        Ten = "Gửi thông báo cho sinh viên trong lớp"
        MoTa = "Giảng viên gửi announcement"
        REQ = "FR-11"
        PreCondition = "Đang ở chi tiết lớp WEB-01"
        Steps = "1. Click 'Gửi thông báo'`n2. Nhập tiêu đề: 'Thông báo lịch thi'`n3. Nhập nội dung`n4. Chọn 'Gửi ngay' hoặc 'Lên lịch'`n5. Click 'Gửi'`n6. Verify toast thành công"
        TestData = "Title: Thông báo lịch thi`nContent: Thi giữa kỳ ngày 20/03"
        Expected = "1. Modal mở ra`n2. Form validation OK`n3. API call thành công`n4. 40 SV nhận thông báo`n5. Toast: 'Đã gửi thông báo'"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Test cả schedule notification"
    },

    # ========== MODULE 4: ADMIN (5 TCs) ==========
    @{
        STT = 26
        Ma = "TC-ADM-001"
        Ten = "Tạo người dùng mới (Sinh viên)"
        MoTa = "Admin tạo tài khoản sinh viên mới"
        REQ = "FR-12"
        PreCondition = "Đã đăng nhập admin@tdtu.edu.vn"
        Steps = "1. Truy cập /admin/users`n2. Click 'Tạo người dùng'`n3. Nhập thông tin:`n   - Email: newstudent@tdtu.edu.vn`n   - Họ tên: Nguyễn Văn Mới`n   - MSSV: 519H0001`n   - Role: Student`n4. Click 'Tạo'`n5. Verify user xuất hiện trong danh sách"
        TestData = "Email: newstudent@tdtu.edu.vn`nName: Nguyễn Văn Mới`nMSSV: 519H0001`nRole: student"
        Expected = "1. Form validation OK`n2. API POST /admin/users thành công`n3. User mới xuất hiện trong table`n4. Email tự động gửi thông tin tài khoản`n5. Password mặc định: password123"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Phải test unique email, MSSV"
    },
    @{
        STT = 27
        Ma = "TC-ADM-002"
        Ten = "Vô hiệu hóa tài khoản người dùng"
        MoTa = "Admin disable tài khoản"
        REQ = "FR-13"
        PreCondition = "Có user active: blocked@tdtu.edu.vn"
        Steps = "1. Truy cập /admin/users`n2. Tìm user blocked@tdtu.edu.vn`n3. Click toggle 'Active' → OFF`n4. Confirm dialog 'Bạn có chắc?'`n5. Verify user is_active = false`n6. Thử đăng nhập với user đó → Phải lỗi"
        TestData = "User: blocked@tdtu.edu.vn`nis_active: true → false"
        Expected = "1. Toggle chuyển sang OFF`n2. API PATCH /admin/users/:id`n3. is_active = false`n4. User không thể đăng nhập`n5. Toast: 'Đã vô hiệu hóa tài khoản'"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Security"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Quan trọng cho quản lý user"
    },
    @{
        STT = 28
        Ma = "TC-ADM-003"
        Ten = "Tạo lớp học phần mới"
        MoTa = "Admin tạo class và assign teacher"
        REQ = "FR-14"
        PreCondition = "Đã đăng nhập admin, có ít nhất 1 teacher, 1 subject"
        Steps = "1. Truy cập /admin/classes`n2. Click 'Tạo lớp'`n3. Nhập:`n   - Mã lớp: TEST-99`n   - Subject: Software Testing`n   - Teacher: teacher@tdtu.edu.vn`n   - Thứ: 2, 4`n   - Tiết: 1-3`n4. Click 'Tạo'`n5. Verify lớp mới xuất hiện"
        TestData = "Code: TEST-99`nSubject: Software Testing`nTeacher ID: 2`nDay: 2,4`nPeriod: 1-3"
        Expected = "1. Form validation OK`n2. API POST /admin/classes thành công`n3. Class xuất hiện trong danh sách`n4. Teacher thấy lớp mới trong /teacher/classes`n5. Toast: 'Đã tạo lớp học'"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Phải test unique class code"
    },
    @{
        STT = 29
        Ma = "TC-ADM-004"
        Ten = "Thêm sinh viên vào lớp học"
        MoTa = "Admin enroll students vào class"
        REQ = "FR-15"
        PreCondition = "Có class TEST-99, có student newstudent@tdtu.edu.vn chưa enroll"
        Steps = "1. Vào chi tiết class TEST-99`n2. Click 'Thêm sinh viên'`n3. Search: newstudent@tdtu.edu.vn`n4. Click Add`n5. Verify student xuất hiện trong class roster"
        TestData = "Class: TEST-99`nStudent: newstudent@tdtu.edu.vn (MSSV: 519H0001)"
        Expected = "1. Modal mở ra với list students`n2. Search hoạt động`n3. Click Add → API POST /admin/classes/:id/students`n4. Student thấy lớp trong /student/schedule`n5. Toast thành công"
        Actual = ""
        Status = "Not Run"
        Priority = "High"
        Type = "Functional"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Test bulk add (nhiều SV cùng lúc)"
    },
    @{
        STT = 30
        Ma = "TC-ADM-005"
        Ten = "Xóa lớp học có sinh viên"
        MoTa = "Kiểm tra không cho xóa class đang có student"
        REQ = "NFR-03"
        PreCondition = "Class TEST-99 có 1 student enrolled"
        Steps = "1. Truy cập /admin/classes`n2. Click 'Xóa' ở lớp TEST-99`n3. Verify hiển thị warning`n4. Confirm`n5. Verify hiển thị lỗi"
        TestData = "Class: TEST-99 (có 1 student)"
        Expected = "Hiển thị lỗi: 'Không thể xóa lớp đang có sinh viên. Vui lòng xóa sinh viên trước.'"
        Actual = ""
        Status = "Not Run"
        Priority = "Medium"
        Type = "Negative Testing, Business Rule"
        Automation = "KHÔNG"
        Assignee = "QA Team"
        Notes = "Data integrity protection"
    }
)

# ============================================
# GHI DỮ LIỆU VÀO EXCEL
# ============================================
$row = 2
foreach ($tc in $testCases) {
    $worksheet.Cells.Item($row, 1) = $tc.STT
    $worksheet.Cells.Item($row, 2) = $tc.Ma
    $worksheet.Cells.Item($row, 3) = $tc.Ten
    $worksheet.Cells.Item($row, 4) = $tc.MoTa
    $worksheet.Cells.Item($row, 5) = $tc.REQ
    $worksheet.Cells.Item($row, 6) = $tc.PreCondition
    $worksheet.Cells.Item($row, 7) = $tc.Steps
    $worksheet.Cells.Item($row, 8) = $tc.TestData
    $worksheet.Cells.Item($row, 9) = $tc.Expected
    $worksheet.Cells.Item($row, 10) = $tc.Actual
    $worksheet.Cells.Item($row, 11) = $tc.Status
    $worksheet.Cells.Item($row, 12) = $tc.Priority
    $worksheet.Cells.Item($row, 13) = $tc.Type
    $worksheet.Cells.Item($row, 14) = $tc.Automation
    $worksheet.Cells.Item($row, 15) = $tc.Assignee
    $worksheet.Cells.Item($row, 16) = $tc.Notes
    
    # Màu cho Priority
    if ($tc.Priority -eq "High") {
        $worksheet.Cells.Item($row, 12).Interior.Color = 255  # Đỏ
        $worksheet.Cells.Item($row, 12).Font.Color = 16777215  # Trắng
    }
    elseif ($tc.Priority -eq "Medium") {
        $worksheet.Cells.Item($row, 12).Interior.Color = 65535  # Vàng
    }
    else {
        $worksheet.Cells.Item($row, 12).Interior.Color = 5296274  # Xanh lá nhạt
    }
    
    # Màu cho Automation
    if ($tc.Automation -eq "CÓ") {
        $worksheet.Cells.Item($row, 14).Interior.Color = 5287936  # Xanh lá
        $worksheet.Cells.Item($row, 14).Font.Color = 16777215  # Trắng
    }
    
    # WrapText cho các cột dài
    $worksheet.Cells.Item($row, 6).WrapText = $true  # Pre-condition
    $worksheet.Cells.Item($row, 7).WrapText = $true  # Steps
    $worksheet.Cells.Item($row, 8).WrapText = $true  # Test Data
    $worksheet.Cells.Item($row, 9).WrapText = $true  # Expected
    
    $row++
}

# ============================================
# FORMAT EXCEL
# ============================================

# Auto-fit columns
$usedRange = $worksheet.UsedRange
$usedRange.Columns.AutoFit() | Out-Null

# Set column widths (vì auto-fit đôi khi quá rộng)
$worksheet.Columns.Item(1).ColumnWidth = 5   # STT
$worksheet.Columns.Item(2).ColumnWidth = 15  # Mã TC
$worksheet.Columns.Item(3).ColumnWidth = 40  # Tên
$worksheet.Columns.Item(4).ColumnWidth = 50  # Mô tả
$worksheet.Columns.Item(5).ColumnWidth = 10  # REQ
$worksheet.Columns.Item(6).ColumnWidth = 50  # Pre-condition
$worksheet.Columns.Item(7).ColumnWidth = 60  # Steps
$worksheet.Columns.Item(8).ColumnWidth = 40  # Test Data
$worksheet.Columns.Item(9).ColumnWidth = 50  # Expected
$worksheet.Columns.Item(10).ColumnWidth = 50 # Actual
$worksheet.Columns.Item(11).ColumnWidth = 12 # Status
$worksheet.Columns.Item(12).ColumnWidth = 12 # Priority
$worksheet.Columns.Item(13).ColumnWidth = 25 # Type
$worksheet.Columns.Item(14).ColumnWidth = 12 # Automation
$worksheet.Columns.Item(15).ColumnWidth = 15 # Assignee
$worksheet.Columns.Item(16).ColumnWidth = 40 # Notes

# Freeze header row
$worksheet.Application.ActiveWindow.SplitRow = 1
$worksheet.Application.ActiveWindow.FreezePanes = $true

# Borders cho toàn bộ table
$usedRange.Borders.LineStyle = 1

# ============================================
# TẠO SHEET 2: SUMMARY
# ============================================
$summarySheet = $workbook.Worksheets.Add()
$summarySheet.Name = "Summary"

$summarySheet.Cells.Item(1, 1) = "BÁO CÁO TỔNG HỢP TEST CASES"
$summarySheet.Cells.Item(1, 1).Font.Size = 16
$summarySheet.Cells.Item(1, 1).Font.Bold = $true

$summarySheet.Cells.Item(3, 1) = "Dự án:"
$summarySheet.Cells.Item(3, 2) = "Hệ thống Quản lý Điểm danh và Thời khóa biểu"

$summarySheet.Cells.Item(4, 1) = "Công nghệ:"
$summarySheet.Cells.Item(4, 2) = "Next.js (Frontend) + Laravel (Backend)"

$summarySheet.Cells.Item(5, 1) = "Ngày tạo:"
$summarySheet.Cells.Item(5, 2) = (Get-Date).ToString("dd/MM/yyyy")

$summarySheet.Cells.Item(7, 1) = "THỐNG KÊ"
$summarySheet.Cells.Item(7, 1).Font.Bold = $true

$summarySheet.Cells.Item(8, 1) = "Tổng số Test Cases:"
$summarySheet.Cells.Item(8, 2) = 30
$summarySheet.Cells.Item(9, 1) = "Độ ưu tiên Cao:"
$summarySheet.Cells.Item(9, 2) = 20
$summarySheet.Cells.Item(10, 1) = "Độ ưu tiên Trung bình:"
$summarySheet.Cells.Item(10, 2) = 8
$summarySheet.Cells.Item(11, 1) = "Độ ưu tiên Thấp:"
$summarySheet.Cells.Item(11, 2) = 2
$summarySheet.Cells.Item(12, 1) = "Tự động hóa:"
$summarySheet.Cells.Item(12, 2) = "7 TCs"
$summarySheet.Cells.Item(12, 2).Font.Bold = $true
$summarySheet.Cells.Item(12, 2).Interior.Color = 5287936

$summarySheet.Columns.Item(1).ColumnWidth = 25
$summarySheet.Columns.Item(2).ColumnWidth = 50

# ============================================
# LƯU FILE
# ============================================
$filePath = "$PSScriptRoot\Nhom6_TestCases_CHUAN.xlsx"
$workbook.SaveAs($filePath)
$workbook.Close()
$excel.Quit()

# Release COM objects
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($worksheet) | Out-Null
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($summarySheet) | Out-Null
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($workbook) | Out-Null
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
[System.GC]::Collect()
[System.GC]::WaitForPendingFinalizers()

Write-Host "✅ ĐÃ TẠO FILE EXCEL THÀNH CÔNG!" -ForegroundColor Green
Write-Host "📁 Đường dẫn: $filePath" -ForegroundColor Cyan
Write-Host ""
Write-Host "📊 NỘI DUNG:" -ForegroundColor Yellow
Write-Host "   - 30 Test Cases đầy đủ" -ForegroundColor White
Write-Host "   - 7 Test Cases tự động hóa (TC-AUTH-001 đến 007)" -ForegroundColor White
Write-Host "   - Phân chia: Authentication (10), Sinh viên (8), Giảng viên (7), Admin (5)" -ForegroundColor White
Write-Host "   - Có Summary sheet" -ForegroundColor White
Write-Host ""
Write-Host "🎯 CÁC CỘT CHUẨN:" -ForegroundColor Yellow
Write-Host "   ✓ STT, Mã TC, Tên, Mô tả" -ForegroundColor Green
Write-Host "   ✓ REQ ID (FR-01, FR-02...)" -ForegroundColor Green
Write-Host "   ✓ Pre-condition, Steps, Test Data" -ForegroundColor Green
Write-Host "   ✓ Expected Result, Actual Result, Status" -ForegroundColor Green
Write-Host "   ✓ Priority (High/Medium/Low với màu)" -ForegroundColor Green
Write-Host "   ✓ Test Type, Automation, Assignee, Notes" -ForegroundColor Green
