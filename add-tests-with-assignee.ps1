# Thêm 5 test cases tự động vào đầu file với phân công người thực hiện
$file = "c:\New folder\TIEULUAN\Nhom6_TestCases (1).xlsx"

Write-Host "=== THÊM 5 TEST CASES TỰ ĐỘNG VÀO ĐẦU FILE ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1] Mở file..."
    $wb = $excel.Workbooks.Open($file)
    $ws = $wb.Worksheets.Item(1)
    
    $totalRows = $ws.UsedRange.Rows.Count
    Write-Host "✓ File có $totalRows dòng"
    
    Write-Host "[2] Insert 5 dòng mới sau header (dòng 2)..."
    $ws.Rows("2:6").Insert(-4121)  # xlShiftDown
    
    Write-Host "[3] Thêm 5 test cases với phân công..."
    
    # Dữ liệu 5 test cases với người thực hiện
    # Trần Minh Chiến: 2 test (TC-AUTH-001, TC-AUTH-002)
    # 3 người khác: mỗi người 1 test
    $testData = @(
        @("TC-AUTH-001", "FR-01", "Đăng nhập thành công với tài khoản sinh viên", 
          "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên", 
          "Playwright (automated)", "Cao", "Trần Minh Chiến"),
        
        @("TC-AUTH-002", "FR-01", "Đăng nhập thành công với tài khoản giảng viên", 
          "1. Mở trang đăng nhập; 2. Nhập email: teacher@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên", 
          "Playwright (automated)", "Cao", "Trần Minh Chiến"),
        
        @("TC-AUTH-003", "FR-01", "Đăng nhập thành công với tài khoản admin", 
          "1. Mở trang đăng nhập; 2. Nhập email: admin@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Chuyển hướng đến /dashboard và hiển thị menu quản trị", 
          "Playwright (automated)", "Cao", "Thành viên 2"),
        
        @("TC-AUTH-004", "FR-01", "Đăng nhập thất bại với email sai", 
          "1. Mở trang đăng nhập; 2. Nhập email: notexist@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi, vẫn ở trang login", 
          "Playwright (automated)", "Cao", "Thành viên 3"),
        
        @("TC-AUTH-005", "FR-01", "Đăng nhập thất bại với mật khẩu sai", 
          "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập mật khẩu: wrongpassword123; 4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi, vẫn ở trang login", 
          "Playwright (automated)", "Cao", "Thành viên 4")
    )
    
    # Thêm vào dòng 2-6
    for ($i = 0; $i -lt 5; $i++) {
        $row = 2 + $i
        $data = $testData[$i]
        
        # Điền 8 cột: ID, Req, Tên, Steps, Expected, Tool, Priority, Người thực hiện
        $ws.Cells.Item($row, 1).Value2 = $data[0]  # ID
        $ws.Cells.Item($row, 2).Value2 = $data[1]  # Requirement
        $ws.Cells.Item($row, 3).Value2 = $data[2]  # Tên
        $ws.Cells.Item($row, 4).Value2 = $data[3]  # Các bước
        $ws.Cells.Item($row, 5).Value2 = $data[4]  # Expected
        $ws.Cells.Item($row, 6).Value2 = $data[5]  # Tool
        $ws.Cells.Item($row, 7).Value2 = $data[6]  # Priority
        $ws.Cells.Item($row, 8).Value2 = $data[7]  # Người thực hiện
        
        # Format: không wrap text
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 8))
        $range.WrapText = $false
        $range.VerticalAlignment = -4160  # xlTop
        
        Write-Host "  ✓ Dòng $row : $($data[0]) - Người thực hiện: $($data[7])"
    }
    
    Write-Host "[4] Lưu file..."
    $wb.Save()
    
    Write-Host "`n✓✓✓ HOÀN TẤT!" -ForegroundColor Green
    Write-Host "`nPhân công:" -ForegroundColor Yellow
    Write-Host "  • Trần Minh Chiến: TC-AUTH-001, TC-AUTH-002 (2 test)" -ForegroundColor Cyan
    Write-Host "  • Thành viên 2: TC-AUTH-003 (1 test)" -ForegroundColor Cyan
    Write-Host "  • Thành viên 3: TC-AUTH-004 (1 test)" -ForegroundColor Cyan
    Write-Host "  • Thành viên 4: TC-AUTH-005 (1 test)" -ForegroundColor Cyan
    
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
