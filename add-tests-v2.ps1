# Script thêm 5 test cases - Version 2 với error handling tốt hơn
$excelPath = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"

try {
    # Tạo Excel COM object
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "Opening Excel file..."
    
    # Mở workbook với ReadOnly = False
    $wb = $excel.Workbooks.Open($excelPath, 0, $false)
    $ws = $wb.Worksheets.Item(1)
    
    Write-Host "Current rows: $($ws.UsedRange.Rows.Count)"
    
    # Dữ liệu 5 test cases
    $testData = @(
        @("TC-AUTH-001", "FR-01", "Đăng nhập thành công với tài khoản sinh viên", "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên", "Playwright"),
        @("TC-AUTH-002", "FR-01", "Đăng nhập thành công với tài khoản giảng viên", "1. Mở trang đăng nhập`n2. Nhập email: teacher@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên", "Playwright"),
        @("TC-AUTH-003", "FR-01", "Đăng nhập thành công với tài khoản admin", "1. Mở trang đăng nhập`n2. Nhập email: admin@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", "Chuyển hướng đến /dashboard và hiển thị menu quản trị", "Playwright"),
        @("TC-AUTH-004", "FR-01", "Đăng nhập thất bại với email sai", "1. Mở trang đăng nhập`n2. Nhập email: notexist@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", "Hiển thị thông báo lỗi, vẫn ở trang login", "Playwright"),
        @("TC-AUTH-005", "FR-01", "Đăng nhập thất bại với mật khẩu sai", "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: wrongpassword123`n4. Click nút Đăng nhập", "Hiển thị thông báo lỗi, vẫn ở trang login", "Playwright")
    )
    
    # Bắt đầu từ dòng 91
    $startRow = 91
    
    for ($i = 0; $i -lt $testData.Count; $i++) {
        $row = $startRow + $i
        $data = $testData[$i]
        
        # Điền dữ liệu vào từng cột
        for ($col = 0; $col -lt $data.Count; $col++) {
            $ws.Cells.Item($row, $col + 1).Value2 = $data[$col]
        }
        
        # Format: Màu xanh lá nhạt + chữ đậm
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 6))
        $range.Interior.Color = 5287936  # RGB(192, 255, 192) - Light green
        $range.Font.Bold = $true
        
        Write-Host "✓ Added row $row : $($data[0]) - $($data[2])"
    }
    
    Write-Host "`nSaving file..."
    
    # Lưu file với SaveAs để force overwrite
    $wb.SaveAs($excelPath)
    
    Write-Host "✓ File saved successfully!"
    
    # Đọc lại để verify
    Write-Host "`nVerifying..."
    for ($i = 91; $i -le 95; $i++) {
        $id = $ws.Cells.Item($i, 1).Text
        $name = $ws.Cells.Item($i, 3).Text
        Write-Host "Row $i : $id - $name"
    }
    
} catch {
    Write-Host "ERROR: $_" -ForegroundColor Red
} finally {
    # Đóng và cleanup
    if ($wb) { $wb.Close($false) }
    if ($excel) { $excel.Quit() }
    
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($ws) | Out-Null
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($wb) | Out-Null
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
