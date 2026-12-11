# Script format lại đơn giản - giống hệt các test khác
$excelPath = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"

Write-Host "=== FORMAT LẠI ĐƠN GIẢN ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    $wb = $excel.Workbooks.Open($excelPath, 0, $false, 5)
    $ws = $wb.Worksheets.Item(1)
    
    Write-Host "Đang format lại cho đơn giản...`n"
    
    # Dữ liệu đơn giản - giống các test khác
    $testData = @(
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
    
    # Thêm vào từ dòng 91
    for ($i = 0; $i -lt $testData.Count; $i++) {
        $row = 91 + $i
        $data = $testData[$i]
        
        # Điền dữ liệu
        $ws.Cells.Item($row, 1).Value2 = $data[0]
        $ws.Cells.Item($row, 2).Value2 = $data[1]
        $ws.Cells.Item($row, 3).Value2 = $data[2]
        $ws.Cells.Item($row, 4).Value2 = $data[3]
        $ws.Cells.Item($row, 5).Value2 = $data[4]
        $ws.Cells.Item($row, 6).Value2 = $data[5]
        
        # Format GIỐNG HỆT các test khác
        $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 6))
        
        # Nền trắng
        $range.Interior.ColorIndex = 0  # Không màu (auto)
        
        # Font bình thường
        $range.Font.Bold = $false
        $range.Font.ColorIndex = 0  # Auto (đen)
        
        # Border giống các dòng khác
        $range.Borders.LineStyle = 1  # xlContinuous
        $range.Borders.Weight = 2     # xlThin
        
        Write-Host "✓ Dòng $row : $($data[0])" -ForegroundColor Green
    }
    
    Write-Host "`nĐang lưu file..."
    $wb.Save()
    
    Write-Host "✓✓✓ XONG! Format đơn giản, giống hệt các test khác" -ForegroundColor Green
    Write-Host "Cột 6 có chữ 'Playwright (automated)' để phân biệt" -ForegroundColor Yellow
    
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
