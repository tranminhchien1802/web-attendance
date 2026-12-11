# Script format lại 5 test cases cho giống các test khác + đánh dấu nổi bật
$excelPath = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"

Write-Host "=== FORMAT LẠI 5 TEST CASES ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    $wb = $excel.Workbooks.Open($excelPath, 0, $false, 5)
    $ws = $wb.Worksheets.Item(1)
    
    Write-Host "Đang format lại 5 test cases...`n"
    
    # Dữ liệu mới với đánh dấu và format giống các test khác
    $testData = @(
        @{
            Row = 91
            ID = "TC-AUTH-001"
            Req = "FR-01"
            Name = "⚡ Đăng nhập thành công với tài khoản sinh viên (TỰ ĐỘNG)"
            Steps = "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
            Expected = "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên"
            Tool = "TỰ ĐỘNG - Playwright automation test"
        },
        @{
            Row = 92
            ID = "TC-AUTH-002"
            Req = "FR-01"
            Name = "⚡ Đăng nhập thành công với tài khoản giảng viên (TỰ ĐỘNG)"
            Steps = "1. Mở trang đăng nhập`n2. Nhập email: teacher@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
            Expected = "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên"
            Tool = "TỰ ĐỘNG - Playwright automation test"
        },
        @{
            Row = 93
            ID = "TC-AUTH-003"
            Req = "FR-01"
            Name = "⚡ Đăng nhập thành công với tài khoản admin (TỰ ĐỘNG)"
            Steps = "1. Mở trang đăng nhập`n2. Nhập email: admin@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
            Expected = "Chuyển hướng đến /dashboard và hiển thị menu quản trị"
            Tool = "TỰ ĐỘNG - Playwright automation test"
        },
        @{
            Row = 94
            ID = "TC-AUTH-004"
            Req = "FR-01"
            Name = "⚡ Đăng nhập thất bại với email sai (TỰ ĐỘNG)"
            Steps = "1. Mở trang đăng nhập`n2. Nhập email: notexist@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
            Expected = "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login"
            Tool = "TỰ ĐỘNG - Playwright automation test"
        },
        @{
            Row = 95
            ID = "TC-AUTH-005"
            Req = "FR-01"
            Name = "⚡ Đăng nhập thất bại với mật khẩu sai (TỰ ĐỘNG)"
            Steps = "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: wrongpassword123`n4. Click nút Đăng nhập"
            Expected = "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login"
            Tool = "TỰ ĐỘNG - Playwright automation test"
        }
    )
    
    foreach ($tc in $testData) {
        $row = $tc.Row
        
        # Update nội dung
        $ws.Cells.Item($row, 1).Value2 = $tc.ID
        $ws.Cells.Item($row, 2).Value2 = $tc.Req
        $ws.Cells.Item($row, 3).Value2 = $tc.Name
        $ws.Cells.Item($row, 4).Value2 = $tc.Steps
        $ws.Cells.Item($row, 5).Value2 = $tc.Expected
        $ws.Cells.Item($row, 6).Value2 = $tc.Tool
        
        # Format giống các test khác: nền trắng, chữ bình thường
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 6))
        $range.Interior.Color = 16777215  # Trắng
        $range.Font.Bold = $false  # Không đậm
        
        # Nhưng làm nổi bật cột ID (TC-AUTH-xxx) bằng màu vàng nhạt
        $ws.Cells.Item($row, 1).Interior.Color = 65535  # Vàng nhạt (RGB: 255, 255, 0)
        $ws.Cells.Item($row, 1).Font.Bold = $true
        
        Write-Host "✓ Dòng $row : $($tc.ID) - Format giống các test khác + đánh dấu ⚡" -ForegroundColor Green
    }
    
    Write-Host "`nĐang lưu file..."
    $wb.Save()
    
    Write-Host "✓✓✓ HOÀN TẤT!" -ForegroundColor Green
    Write-Host "`nĐặc điểm nhận biết test tự động:" -ForegroundColor Cyan
    Write-Host "  • Icon ⚡ ở đầu tên test" -ForegroundColor Yellow
    Write-Host "  • Có chữ (TỰ ĐỘNG) trong tên" -ForegroundColor Yellow
    Write-Host "  • Cột 6 ghi: TỰ ĐỘNG - Playwright automation test" -ForegroundColor Yellow
    Write-Host "  • Cột ID (TC-AUTH-xxx) có màu vàng nhạt" -ForegroundColor Yellow
    
    $wb.Close($true)
    
} catch {
    Write-Host "✗ LỖI: $_" -ForegroundColor Red
} finally {
    if ($wb) { try { $wb.Close($false) } catch {} }
    if ($excel) { $excel.Quit() }
    
    if ($ws) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($ws) | Out-Null }
    if ($wb) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($wb) | Out-Null }
    if ($excel) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null }
    
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
