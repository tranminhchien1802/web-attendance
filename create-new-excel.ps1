# Tạo file Excel MỚI HOÀN TOÀN - copy 90 dòng cũ + thêm 5 dòng mới
$oldFile = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"
$newFile = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases_NEW.xlsx"

Write-Host "=== TẠO FILE EXCEL MỚI ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1] Đọc file cũ..."
    $oldWb = $excel.Workbooks.Open($oldFile)
    $oldWs = $oldWb.Worksheets.Item(1)
    
    Write-Host "[2] Tạo file mới..."
    $newWb = $excel.Workbooks.Add()
    $newWs = $newWb.Worksheets.Item(1)
    
    Write-Host "[3] Copy 90 dòng cũ..."
    # Copy toàn bộ 90 dòng
    $oldRange = $oldWs.Range($oldWs.Cells.Item(1, 1), $oldWs.Cells.Item(90, 10))
    $oldRange.Copy()
    $newWs.Cells.Item(1, 1).PasteSpecial(-4163)  # xlPasteAll
    $excel.CutCopyMode = 0
    
    Write-Host "[4] Thêm 5 test cases mới (dòng 91-95)..."
    
    # Dữ liệu 5 test cases
    $newTests = @(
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
    
    for ($i = 0; $i -lt $newTests.Count; $i++) {
        $row = 91 + $i
        $data = $newTests[$i]
        
        for ($col = 0; $col -lt 6; $col++) {
            $newWs.Cells.Item($row, $col + 1).Value2 = $data[$col]
        }
        
        Write-Host "  ✓ Thêm $($data[0])"
    }
    
    Write-Host "[5] Đóng file cũ..."
    $oldWb.Close($false)
    
    Write-Host "[6] Lưu file mới..."
    $newWb.SaveAs($newFile)
    $newWb.Close($false)
    
    Write-Host "`n✓✓✓ XONG! File mới:" -ForegroundColor Green
    Write-Host "    $newFile" -ForegroundColor Yellow
    Write-Host "`nBạn kiểm tra file mới, nếu OK thì:" -ForegroundColor Cyan
    Write-Host "1. Xóa file cũ: Nhom6_TestCases.xlsx"
    Write-Host "2. Đổi tên file mới: Nhom6_TestCases_NEW.xlsx → Nhom6_TestCases.xlsx"
    
} catch {
    Write-Host "✗ LỖI: $_" -ForegroundColor Red
} finally {
    if ($oldWb) { try { $oldWb.Close($false) } catch {} }
    if ($newWb) { try { $newWb.Close($false) } catch {} }
    if ($excel) { $excel.Quit() }
    
    [System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
