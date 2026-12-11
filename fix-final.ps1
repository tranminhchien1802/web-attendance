# Fix cuối cùng: Di chuyển 5 test lên đầu + format đúng
$file = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"

Write-Host "=== SỬA LẦN CUỐI ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1] Mở file..."
    $wb = $excel.Workbooks.Open($file)
    $ws = $wb.Worksheets.Item(1)
    
    Write-Host "[2] Copy 5 test cases từ dòng 91-95..."
    # Copy 5 dòng
    $sourceRange = $ws.Range($ws.Cells.Item(91, 1), $ws.Cells.Item(95, 6))
    $sourceRange.Copy()
    
    Write-Host "[3] Insert 5 dòng mới sau header (dòng 2)..."
    # Insert 5 dòng trống tại dòng 2
    $ws.Rows("2:6").Insert(-4121)  # xlShiftDown
    
    Write-Host "[4] Paste vào dòng 2-6..."
    # Paste vào dòng 2
    $ws.Cells.Item(2, 1).PasteSpecial(-4163)  # xlPasteAll
    $excel.CutCopyMode = 0
    
    Write-Host "[5] Xóa 5 dòng cũ ở cuối (giờ ở dòng 96-100)..."
    # Sau khi insert, 5 dòng cũ giờ ở vị trí 96-100
    $ws.Rows("96:100").Delete(-4162)  # xlShiftUp
    
    Write-Host "[6] Format lại dòng 2-6 cho đúng..."
    
    # Dữ liệu đúng (không xuống dòng lung tung)
    $correctData = @(
        @("TC-AUTH-001", "FR-01", "Đăng nhập thành công với tài khoản sinh viên", 
          "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên", 
          "Playwright (automated)"),
        @("TC-AUTH-002", "FR-01", "Đăng nhập thành công với tài khoản giảng viên", 
          "1. Mở trang đăng nhập; 2. Nhập email: teacher@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên", 
          "Playwright (automated)"),
        @("TC-AUTH-003", "FR-01", "Đăng nhập thành công với tài khoản admin", 
          "1. Mở trang đăng nhập; 2. Nhập email: admin@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Chuyển hướng đến /dashboard và hiển thị menu quản trị", 
          "Playwright (automated)"),
        @("TC-AUTH-004", "FR-01", "Đăng nhập thất bại với email sai", 
          "1. Mở trang đăng nhập; 2. Nhập email: notexist@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi, vẫn ở trang login", 
          "Playlist (automated)"),
        @("TC-AUTH-005", "FR-01", "Đăng nhập thất bại với mật khẩu sai", 
          "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập mật khẩu: wrongpassword123; 4. Click nút Đăng nhập", 
          "Hiển thị thông báo lỗi, vẫn ở trang login", 
          "Playwright (automated)")
    )
    
    # Điền lại dữ liệu đúng
    for ($i = 0; $i -lt 5; $i++) {
        $row = 2 + $i
        $data = $correctData[$i]
        
        for ($col = 0; $col -lt 6; $col++) {
            $cell = $ws.Cells.Item($row, $col + 1)
            $cell.Value2 = $data[$col]
            $cell.WrapText = $false  # Không wrap text
            $cell.VerticalAlignment = -4160  # xlTop
        }
        
        # Set row height tự động
        $ws.Rows($row).AutoFit()
        
        Write-Host "  ✓ Dòng $row : $($data[0])"
    }
    
    Write-Host "[7] Lưu file..."
    $wb.Save()
    
    Write-Host "`n✓✓✓ HOÀN TẤT!" -ForegroundColor Green
    Write-Host "5 test cases giờ ở dòng 2-6 (ngay sau header)" -ForegroundColor Yellow
    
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
