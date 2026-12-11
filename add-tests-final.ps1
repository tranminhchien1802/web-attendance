# Script thêm 5 test cases - Final version
$excelPath = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"

Write-Host "=== THÊM 5 TEST CASES VÀO EXCEL ===" -ForegroundColor Cyan
Write-Host "File: $excelPath`n"

try {
    # Tạo Excel object
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1/5] Đang mở file Excel..." -ForegroundColor Yellow
    
    # Mở file với tham số: UpdateLinks=0, ReadOnly=False, Format=5 (Excel)
    $wb = $excel.Workbooks.Open($excelPath, 0, $false, 5)
    $ws = $wb.Worksheets.Item(1)
    
    $currentRows = $ws.UsedRange.Rows.Count
    Write-Host "✓ File đã mở. Số dòng hiện tại: $currentRows" -ForegroundColor Green
    
    Write-Host "`n[2/5] Chuẩn bị dữ liệu..." -ForegroundColor Yellow
    
    # Dữ liệu 5 test cases - mỗi phần tử là 1 mảng 6 cột
    $testData = @(
        @("TC-AUTH-001", "FR-01", "Đăng nhập thành công với tài khoản sinh viên", 
          "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên", 
          "Playwright"),
        
        @("TC-AUTH-002", "FR-01", "Đăng nhập thành công với tài khoản giảng viên", 
          "1. Mở trang đăng nhập`n2. Nhập email: teacher@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên", 
          "Playwright"),
        
        @("TC-AUTH-003", "FR-01", "Đăng nhập thành công với tài khoản admin", 
          "1. Mở trang đăng nhập`n2. Nhập email: admin@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Chuyển hướng đến /dashboard và hiển thị menu quản trị", 
          "Playwright"),
        
        @("TC-AUTH-004", "FR-01", "Đăng nhập thất bại với email sai", 
          "1. Mở trang đăng nhập`n2. Nhập email: notexist@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login", 
          "Playwright"),
        
        @("TC-AUTH-005", "FR-01", "Đăng nhập thất bại với mật khẩu sai", 
          "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: wrongpassword123`n4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login", 
          "Playwright")
    )
    
    Write-Host "✓ Đã chuẩn bị 5 test cases" -ForegroundColor Green
    
    Write-Host "`n[3/5] Đang ghi dữ liệu vào Excel..." -ForegroundColor Yellow
    
    # Bắt đầu từ dòng 91
    $startRow = 91
    
    for ($i = 0; $i -lt $testData.Count; $i++) {
        $row = $startRow + $i
        $data = $testData[$i]
        
        Write-Host "  → Dòng $row : $($data[0])..." -NoNewline
        
        # Điền từng cột
        $ws.Cells.Item($row, 1).Value2 = $data[0]  # Test ID
        $ws.Cells.Item($row, 2).Value2 = $data[1]  # Requirement
        $ws.Cells.Item($row, 3).Value2 = $data[2]  # Tên test
        $ws.Cells.Item($row, 4).Value2 = $data[3]  # Các bước
        $ws.Cells.Item($row, 5).Value2 = $data[4]  # Kết quả mong đợi
        $ws.Cells.Item($row, 6).Value2 = $data[5]  # Công cụ
        
        # Format: Màu xanh lá + chữ đậm
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 6))
        $range.Interior.Color = 5287936  # RGB(192, 255, 192)
        $range.Font.Bold = $true
        
        Write-Host " ✓" -ForegroundColor Green
    }
    
    Write-Host "`n[4/5] Đang lưu file..." -ForegroundColor Yellow
    
    # Lưu file
    $wb.Save()
    
    Write-Host "✓ File đã lưu thành công!" -ForegroundColor Green
    
    Write-Host "`n[5/5] Kiểm tra kết quả..." -ForegroundColor Yellow
    
    # Verify
    $newRows = $ws.UsedRange.Rows.Count
    Write-Host "✓ Tổng số dòng sau khi thêm: $newRows" -ForegroundColor Green
    
    Write-Host "`nDữ liệu đã thêm:" -ForegroundColor Cyan
    for ($i = 91; $i -le 95; $i++) {
        $id = $ws.Cells.Item($i, 1).Text
        $name = $ws.Cells.Item($i, 3).Text
        $tool = $ws.Cells.Item($i, 6).Text
        Write-Host "  Dòng $i : $id - $name [$tool]" -ForegroundColor White
    }
    
    # Đóng workbook
    $wb.Close($true)  # Save changes = true
    
    Write-Host "`n========================================" -ForegroundColor Green
    Write-Host "✓✓✓ HOÀN TẤT! Đã thêm 5 test cases" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    
} catch {
    Write-Host "`n✗ LỖI: $_" -ForegroundColor Red
    Write-Host "Chi tiết: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    # Cleanup
    if ($wb) { 
        try { $wb.Close($false) } catch {} 
    }
    if ($excel) { 
        $excel.Quit() 
    }
    
    # Release COM objects
    if ($ws) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($ws) | Out-Null }
    if ($wb) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($wb) | Out-Null }
    if ($excel) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null }
    
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
