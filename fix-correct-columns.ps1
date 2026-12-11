# Sửa lại ĐÚNG CỘT theo cấu trúc thực tế
$file = "c:\New folder\TIEULUAN\Nhom6_TestCases (1).xlsx"

Write-Host "=== SỬA LẠI ĐÚNG CỘT ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1] Mở file..."
    $wb = $excel.Workbooks.Open($file)
    $ws = $wb.Worksheets.Item(1)
    
    Write-Host "[2] Điền lại theo đúng cấu trúc..."
    
    # CẤU TRÚC ĐÚNG (theo header):
    # Cột 1: Mã test case
    # Cột 2: REQ
    # Cột 3: Tên ca
    # Cột 4: Phạm vi
    # Cột 5: Ưu tiên
    # Cột 6: Tiền điều kiện
    # Cột 7: Dữ liệu và bước thực hiện
    # Cột 8: Kết quả mong đợi
    # Cột 9: Kết quả thực tế
    # Cột 10: Technique
    # Cột 11: Covers
    # Cột 12: Written by
    
    $testData = @(
        @{
            ID = "TC-AUTH-001"
            REQ = "FR-01"
            Name = "Đăng nhập thành công với tài khoản sinh viên"
            Scope = "Hộp đen"
            Priority = "Cao"
            Precondition = "Playwright automated test; Hệ thống đang chạy; Tài khoản demo student@hcmute.edu.vn tồn tại"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập password: 123456; 4. Click Đăng nhập"
            Expected = "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên"
            Actual = ""
            Technique = "Automation"
            Covers = "Đăng nhập sinh viên"
            WrittenBy = "Trần Minh Chiến"
        },
        @{
            ID = "TC-AUTH-002"
            REQ = "FR-01"
            Name = "Đăng nhập thành công với tài khoản giảng viên"
            Scope = "Hộp đen"
            Priority = "Cao"
            Precondition = "Playwright automated test; Hệ thống đang chạy; Tài khoản demo teacher@hcmute.edu.vn tồn tại"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: teacher@hcmute.edu.vn; 3. Nhập password: 123456; 4. Click Đăng nhập"
            Expected = "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên"
            Actual = ""
            Technique = "Automation"
            Covers = "Đăng nhập giảng viên"
            WrittenBy = "Trần Minh Chiến"
        },
        @{
            ID = "TC-AUTH-003"
            REQ = "FR-01"
            Name = "Đăng nhập thành công với tài khoản admin"
            Scope = "Hộp đen"
            Priority = "Cao"
            Precondition = "Playwright automated test; Hệ thống đang chạy; Tài khoản demo admin@hcmute.edu.vn tồn tại"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: admin@hcmute.edu.vn; 3. Nhập password: 123456; 4. Click Đăng nhập"
            Expected = "Chuyển hướng đến /dashboard và hiển thị menu quản trị"
            Actual = ""
            Technique = "Automation"
            Covers = "Đăng nhập admin"
            WrittenBy = "Thành viên 2"
        },
        @{
            ID = "TC-AUTH-004"
            REQ = "FR-01"
            Name = "Đăng nhập thất bại với email không tồn tại"
            Scope = "Hộp đen"
            Priority = "Cao"
            Precondition = "Playwright automated test; Hệ thống đang chạy; Email notexist@hcmute.edu.vn không tồn tại trong hệ thống"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: notexist@hcmute.edu.vn; 3. Nhập password: 123456; 4. Click Đăng nhập"
            Expected = "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác'; Vẫn ở trang login"
            Actual = ""
            Technique = "Automation"
            Covers = "Xử lý lỗi đăng nhập"
            WrittenBy = "Thành viên 3"
        },
        @{
            ID = "TC-AUTH-005"
            REQ = "FR-01"
            Name = "Đăng nhập thất bại với mật khẩu sai"
            Scope = "Hộp đen"
            Priority = "Cao"
            Precondition = "Playwright automated test; Hệ thống đang chạy; Tài khoản student@hcmute.edu.vn tồn tại nhưng mật khẩu đúng là 123456"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập password: wrongpassword123; 4. Click Đăng nhập"
            Expected = "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác'; Vẫn ở trang login"
            Actual = ""
            Technique = "Automation"
            Covers = "Xử lý lỗi đăng nhập"
            WrittenBy = "Thành viên 4"
        }
    )
    
    # Xóa và điền lại đúng
    for ($i = 0; $i -lt 5; $i++) {
        $row = 2 + $i
        $data = $testData[$i]
        
        # Xóa hết 12 cột
        for($col = 1; $col -le 12; $col++) {
            $ws.Cells.Item($row, $col).Value2 = ""
        }
        
        # Điền đúng cột
        $ws.Cells.Item($row, 1).Value2 = $data.ID
        $ws.Cells.Item($row, 2).Value2 = $data.REQ
        $ws.Cells.Item($row, 3).Value2 = $data.Name
        $ws.Cells.Item($row, 4).Value2 = $data.Scope
        $ws.Cells.Item($row, 5).Value2 = $data.Priority
        $ws.Cells.Item($row, 6).Value2 = $data.Precondition
        $ws.Cells.Item($row, 7).Value2 = $data.Steps
        $ws.Cells.Item($row, 8).Value2 = $data.Expected
        $ws.Cells.Item($row, 9).Value2 = $data.Actual
        $ws.Cells.Item($row, 10).Value2 = $data.Technique
        $ws.Cells.Item($row, 11).Value2 = $data.Covers
        $ws.Cells.Item($row, 12).Value2 = $data.WrittenBy
        
        # Format
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 12))
        $range.WrapText = $true
        $range.VerticalAlignment = -4160  # xlTop
        
        # Auto fit
        $ws.Rows($row).AutoFit()
        
        Write-Host "  ✓ $($data.ID) - $($data.WrittenBy)"
    }
    
    Write-Host "[3] Lưu file..."
    $wb.Save()
    
    Write-Host "`n✓✓✓ ĐÃ SỬA ĐÚNG CỘT!" -ForegroundColor Green
    Write-Host "Giờ format giống BB-A01 rồi!" -ForegroundColor Yellow
    
    $wb.Close($false)
    
} catch {
    Write-Host "✗ LỖI: $_" -ForegroundColor Red
} finally {
    if ($wb) { try { $wb.Close($false) } catch {} }
    if ($excel) { $excel.Quit() }
    
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
