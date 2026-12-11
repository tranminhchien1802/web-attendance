# Sửa lại 5 test cases cho giống format chuyên nghiệp như BB-A01
$file = "c:\New folder\TIEULUAN\Nhom6_TestCases (1).xlsx"

Write-Host "=== SỬA FORMAT CHUYÊN NGHIỆP ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1] Mở file..."
    $wb = $excel.Workbooks.Open($file)
    $ws = $wb.Worksheets.Item(1)
    
    Write-Host "[2] Đọc format của BB-A01 để học theo..."
    # Đọc 1 dòng BB-A01 để xem cấu trúc
    $sampleRow = 7  # BB-A01 sau khi insert 5 dòng
    Write-Host "Sample row structure:"
    for($col = 1; $col -le 10; $col++) {
        $val = $ws.Cells.Item($sampleRow, $col).Text
        if($val) {
            Write-Host "  Col $col : $val"
        }
    }
    
    Write-Host "`n[3] Sửa lại 5 test cases theo format chuẩn..."
    
    # Dữ liệu mới - format giống BB-A01, BB-A02...
    # Cột 1: Mã TC
    # Cột 2: Yêu cầu
    # Cột 3: Tên test case
    # Cột 4: Các bước (ngắn gọn, không chi tiết quá)
    # Cột 5: Độ ưu tiên
    # Cột 6: Fixture/Setup (giống BB-A01)
    # Cột 7: Kết quả mong đợi
    # Cột 8: Người thực hiện (nếu có cột này)
    
    $testData = @(
        @{
            ID = "TC-AUTH-001"
            Req = "FR-01"
            Name = "Đăng nhập thành công với tài khoản sinh viên"
            Steps = "Đăng nhập hợp lệ"
            Priority = "Cao"
            Fixture = "Playwright automated test; Dùng tài khoản student@hcmute.edu.vn demo, chạy script fe/tests/auth.spec.js"
            Expected = "Chuyển hướng /student/Index, hiển thị dashboard sinh viên"
            Assignee = "Trần Minh Chiến"
        },
        @{
            ID = "TC-AUTH-002"
            Req = "FR-01"
            Name = "Đăng nhập thành công với tài khoản giảng viên"
            Steps = "Đăng nhập hợp lệ"
            Priority = "Cao"
            Fixture = "Playwright automated test; Dùng tài khoản teacher@hcmute.edu.vn demo, chạy script fe/tests/auth.spec.js"
            Expected = "Chuyển hướng /teacher/Index, hiển thị dashboard giảng viên"
            Assignee = "Trần Minh Chiến"
        },
        @{
            ID = "TC-AUTH-003"
            Req = "FR-01"
            Name = "Đăng nhập thành công với tài khoản admin"
            Steps = "Đăng nhập hợp lệ"
            Priority = "Cao"
            Fixture = "Playwright automated test; Dùng tài khoản admin@hcmute.edu.vn demo, chạy script fe/tests/auth.spec.js"
            Expected = "Chuyển hướng /dashboard, hiển thị menu quản trị"
            Assignee = "Thành viên 2"
        },
        @{
            ID = "TC-AUTH-004"
            Req = "FR-01"
            Name = "Đăng nhập thất bại với email không tồn tại"
            Steps = "Đăng nhập email sai"
            Priority = "Cao"
            Fixture = "Playwright automated test; Email notexist@hcmute.edu.vn không tồn tại, chạy script fe/tests/auth.spec.js"
            Expected = "Hiển thị lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login"
            Assignee = "Thành viên 3"
        },
        @{
            ID = "TC-AUTH-005"
            Req = "FR-01"
            Name = "Đăng nhập thất bại với mật khẩu sai"
            Steps = "Đăng nhập mật khẩu sai"
            Priority = "Cao"
            Fixture = "Playwright automated test; Dùng email đúng student@hcmute.edu.vn nhưng password sai, chạy script fe/tests/auth.spec.js"
            Expected = "Hiển thị lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login"
            Assignee = "Thành viên 4"
        }
    )
    
    # Điền lại dữ liệu
    for ($i = 0; $i -lt 5; $i++) {
        $row = 2 + $i
        $data = $testData[$i]
        
        # Clear old data
        for($col = 1; $col -le 10; $col++) {
            $ws.Cells.Item($row, $col).Value2 = ""
        }
        
        # Fill new data theo format chuẩn
        $ws.Cells.Item($row, 1).Value2 = $data.ID
        $ws.Cells.Item($row, 2).Value2 = $data.Req
        $ws.Cells.Item($row, 3).Value2 = $data.Name
        $ws.Cells.Item($row, 4).Value2 = $data.Steps
        $ws.Cells.Item($row, 5).Value2 = $data.Priority
        $ws.Cells.Item($row, 6).Value2 = $data.Fixture
        $ws.Cells.Item($row, 7).Value2 = $data.Expected
        $ws.Cells.Item($row, 8).Value2 = $data.Assignee
        
        # Format giống các dòng khác
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 8))
        $range.WrapText = $true  # Wrap text giống BB-A01
        $range.VerticalAlignment = -4160  # xlTop
        $range.HorizontalAlignment = -4131  # xlLeft
        
        # Auto fit row height
        $ws.Rows($row).AutoFit()
        
        Write-Host "  ✓ $($data.ID) - Format chuẩn"
    }
    
    Write-Host "[4] Lưu file..."
    $wb.Save()
    
    Write-Host "`n✓✓✓ HOÀN TẤT!" -ForegroundColor Green
    Write-Host "5 test cases đã được format lại giống BB-A01, BB-A02..." -ForegroundColor Yellow
    
    $wb.Close($false)
    
} catch {
    Write-Host "✗ LỖI: $_" -ForegroundColor Red
    Write-Host $_.Exception.Message
} finally {
    if ($wb) { try { $wb.Close($false) } catch {} }
    if ($excel) { $excel.Quit() }
    
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
