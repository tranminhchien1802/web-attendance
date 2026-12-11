# Script xóa hết format và làm lại từ đầu
$excelPath = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"

Write-Host "=== XÓA FORMAT VÀ LÀM LẠI ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1] Đang mở file..."
    $wb = $excel.Workbooks.Open($excelPath, 0, $false, 5)
    $ws = $wb.Worksheets.Item(1)
    
    Write-Host "[2] Xóa hết format của dòng 91-95..."
    
    # XÓA HẾT format của 5 dòng
    for ($row = 91; $row -le 95; $row++) {
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 6))
        
        # Xóa background color
        $range.Interior.Pattern = -4142  # xlNone
        $range.Interior.ColorIndex = -4142  # xlColorIndexNone
        
        # Reset font
        $range.Font.Bold = $false
        $range.Font.ColorIndex = -4105  # xlColorIndexAutomatic
        
        Write-Host "  ✓ Đã xóa format dòng $row"
    }
    
    Write-Host "[3] Điền lại dữ liệu sạch..."
    
    # Dữ liệu sạch
    $data = @(
        @("TC-AUTH-001", "FR-01", "Đăng nhập thành công với tài khoản sinh viên", 
          "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên", 
          "Playwright (automated)"),
        @("TC-AUTH-002", "FR-01", "Đăng nhập thành công với tài khoản giảng viên", 
          "1. Mở trang đăng nhập`n2. Nhập email: teacher@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên", 
          "Playwright (automated)"),
        @("TC-AUTH-003", "FR-01", "Đăng nhập thành công với tài khoản admin", 
          "1. Mở trang đăng nhập`n2. Nhập email: admin@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Chuyển hướng đến /dashboard và hiển thị menu quản trị", 
          "Playwright (automated)"),
        @("TC-AUTH-004", "FR-01", "Đăng nhập thất bại với email sai", 
          "1. Mở trang đăng nhập`n2. Nhập email: notexist@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi, vẫn ở trang login", 
          "Playwright (automated)"),
        @("TC-AUTH-005", "FR-01", "Đăng nhập thất bại với mật khẩu sai", 
          "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: wrongpassword123`n4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi, vẫn ở trang login", 
          "Playwright (automated)")
    )
    
    for ($i = 0; $i -lt $data.Count; $i++) {
        $row = 91 + $i
        $rowData = $data[$i]
        
        for ($col = 0; $col -lt 6; $col++) {
            $ws.Cells.Item($row, $col + 1).Value2 = $rowData[$col]
        }
        
        Write-Host "  ✓ Đã điền dữ liệu dòng $row"
    }
    
    Write-Host "[4] Lưu file với SaveAs..."
    
    # Force save với SaveAs
    $wb.SaveAs($excelPath, [Type]::Missing, [Type]::Missing, [Type]::Missing, $false, $false)
    
    Write-Host "[5] Kiểm tra lại..."
    
    # Verify background color
    for ($row = 91; $row -le 95; $row++) {
        $bgColor = $ws.Cells.Item($row, 1).Interior.Color
        $id = $ws.Cells.Item($row, 1).Text
        Write-Host "  Dòng $row ($id): Background Color = $bgColor"
    }
    
    Write-Host "`n✓✓✓ HOÀN TẤT!" -ForegroundColor Green
    
    $wb.Close($true)
    
} catch {
    Write-Host "✗ LỖI: $_" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
} finally {
    if ($wb) { try { $wb.Close($false) } catch {} }
    if ($excel) { $excel.Quit() }
    
    if ($ws) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($ws) | Out-Null }
    if ($wb) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($wb) | Out-Null }
    if ($excel) { [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null }
    
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}

Write-Host "`nGiờ hãy mở lại Excel xem!" -ForegroundColor Yellow
