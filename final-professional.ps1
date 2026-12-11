# Làm lại CHUẨN CHUYÊN NGHIỆP - copy format từ BB-A01
$file = "c:\New folder\TIEULUAN\Nhom6_TestCases (1).xlsx"

Write-Host "=== LÀM LẠI CHUẨN CHUYÊN NGHIỆP ===" -ForegroundColor Cyan

try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    
    Write-Host "[1] Mở file và phân tích BB-A01..."
    $wb = $excel.Workbooks.Open($file)
    $ws = $wb.Worksheets.Item(1)
    
    # Tìm dòng BB-A01 (có thể ở dòng 7 sau khi insert)
    $bbRow = 7
    
    # Đọc format của BB-A01
    Write-Host "Format mẫu BB-A01:"
    $sampleBgColor = $ws.Cells.Item($bbRow, 1).Interior.Color
    $sampleFontColor = $ws.Cells.Item($bbRow, 1).Font.Color
    $sampleFontBold = $ws.Cells.Item($bbRow, 1).Font.Bold
    Write-Host "  BG Color: $sampleBgColor"
    Write-Host "  Font Color: $sampleFontColor"
    Write-Host "  Font Bold: $sampleFontBold"
    
    Write-Host "`n[2] Xóa 5 dòng cũ (2-6) và insert lại..."
    # Xóa 5 dòng cũ
    $ws.Rows("2:6").Delete(-4162)  # xlShiftUp
    
    # Insert 5 dòng mới
    $ws.Rows("2:6").Insert(-4121)  # xlShiftDown
    
    Write-Host "[3] Copy format từ BB-A01 và điền dữ liệu..."
    
    # Dữ liệu 5 test cases
    $tests = @(
        @{
            ID = "TC-AUTH-001"
            REQ = "FR-01"
            Name = "Đăng nhập thành công với tài khoản sinh viên"
            Scope = "Hộp đen"
            Priority = "Cao"
            Pre = "Playwright automated test; Hệ thống đang chạy; Tài khoản demo student@hcmute.edu.vn tồn tại"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập"
            Expected = "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên"
            Tech = "Automation"
            Covers = "Đăng nhập sinh viên"
            Writer = "Trần Minh Chiến"
        },
        @{
            ID = "TC-AUTH-002"
            REQ = "FR-01"
            Name = "Đăng nhập thành công với tài khoản giảng viên"
            Scope = "Hộp đen"
            Priority = "Cao"
            Pre = "Playwright automated test; Hệ thống đang chạy; Tài khoản demo teacher@hcmute.edu.vn tồn tại"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: teacher@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập"
            Expected = "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên"
            Tech = "Automation"
            Covers = "Đăng nhập giảng viên"
            Writer = "Trần Minh Chiến"
        },
        @{
            ID = "TC-AUTH-003"
            REQ = "FR-01"
            Name = "Đăng nhập thành công với tài khoản admin"
            Scope = "Hộp đen"
            Priority = "Cao"
            Pre = "Playwright automated test; Hệ thống đang chạy; Tài khoản demo admin@hcmute.edu.vn tồn tại"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: admin@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập"
            Expected = "Chuyển hướng đến /dashboard và hiển thị menu quản trị"
            Tech = "Automation"
            Covers = "Đăng nhập admin"
            Writer = "Thành viên 2"
        },
        @{
            ID = "TC-AUTH-004"
            REQ = "FR-01"
            Name = "Đăng nhập thất bại với email không tồn tại"
            Scope = "Hộp đen"
            Priority = "Cao"
            Pre = "Playwright automated test; Hệ thống đang chạy; Email notexist@hcmute.edu.vn không tồn tại"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: notexist@hcmute.edu.vn; 3. Nhập mật khẩu: 123456; 4. Click nút Đăng nhập"
            Expected = "Hiển thị lỗi 'Email hoặc mật khẩu không chính xác'; Vẫn ở trang login"
            Tech = "Automation"
            Covers = "Xử lý lỗi đăng nhập"
            Writer = "Thành viên 3"
        },
        @{
            ID = "TC-AUTH-005"
            REQ = "FR-01"
            Name = "Đăng nhập thất bại với mật khẩu sai"
            Scope = "Hộp đen"
            Priority = "Cao"
            Pre = "Playwright automated test; Hệ thống đang chạy; Tài khoản student@hcmute.edu.vn tồn tại nhưng mật khẩu đúng là 123456"
            Steps = "1. Mở trang đăng nhập; 2. Nhập email: student@hcmute.edu.vn; 3. Nhập mật khẩu sai: wrongpassword123; 4. Click nút Đăng nhập"
            Expected = "Hiển thị lỗi 'Email hoặc mật khẩu không chính xác'; Vẫn ở trang login"
            Tech = "Automation"
            Covers = "Xử lý lỗi đăng nhập"
            Writer = "Thành viên 4"
        }
    )
    
    for ($i = 0; $i -lt 5; $i++) {
        $row = 2 + $i
        $t = $tests[$i]
        
        # Điền dữ liệu
        $ws.Cells.Item($row, 1).Value2 = $t.ID
        $ws.Cells.Item($row, 2).Value2 = $t.REQ
        $ws.Cells.Item($row, 3).Value2 = $t.Name
        $ws.Cells.Item($row, 4).Value2 = $t.Scope
        $ws.Cells.Item($row, 5).Value2 = $t.Priority
        $ws.Cells.Item($row, 6).Value2 = $t.Pre
        $ws.Cells.Item($row, 7).Value2 = $t.Steps
        $ws.Cells.Item($row, 8).Value2 = $t.Expected
        $ws.Cells.Item($row, 9).Value2 = ""  # Kết quả thực tế - trống
        $ws.Cells.Item($row, 10).Value2 = $t.Tech
        $ws.Cells.Item($row, 11).Value2 = $t.Covers
        $ws.Cells.Item($row, 12).Value2 = $t.Writer
        
        # Copy FORMAT từ BB-A01 (dòng 7 sau khi xóa/insert lại)
        $sourceRow = $ws.Rows(7)
        $targetRow = $ws.Rows($row)
        
        # Copy toàn bộ format của dòng
        $sourceRow.Copy()
        $targetRow.PasteSpecial(-4122)  # xlPasteFormats
        $excel.CutCopyMode = 0
        
        # Nhưng GHI ĐÈ lại dữ liệu (vì paste format sẽ xóa data)
        $ws.Cells.Item($row, 1).Value2 = $t.ID
        $ws.Cells.Item($row, 2).Value2 = $t.REQ
        $ws.Cells.Item($row, 3).Value2 = $t.Name
        $ws.Cells.Item($row, 4).Value2 = $t.Scope
        $ws.Cells.Item($row, 5).Value2 = $t.Priority
        $ws.Cells.Item($row, 6).Value2 = $t.Pre
        $ws.Cells.Item($row, 7).Value2 = $t.Steps
        $ws.Cells.Item($row, 8).Value2 = $t.Expected
        $ws.Cells.Item($row, 9).Value2 = ""
        $ws.Cells.Item($row, 10).Value2 = $t.Tech
        $ws.Cells.Item($row, 11).Value2 = $t.Covers
        $ws.Cells.Item($row, 12).Value2 = $t.Writer
        
        Write-Host "  ✓ $($t.ID) - Format từ BB-A01"
    }
    
    Write-Host "[4] Lưu file..."
    $wb.Save()
    
    Write-Host "`n✓✓✓ HOÀN TẤT - CHUẨN CHUYÊN NGHIỆP!" -ForegroundColor Green
    Write-Host "Format giống HỆT BB-A01!" -ForegroundColor Yellow
    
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
