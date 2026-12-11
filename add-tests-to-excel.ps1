# Script thêm 5 test cases vào Excel file
$excelPath = "c:\New folder\TIEULUAN\BaoCao_Nhom6\Nhom6_TestCases.xlsx"

# Tạo Excel COM object
$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false

# Mở workbook
$wb = $excel.Workbooks.Open($excelPath)
$ws = $wb.Worksheets.Item(1)

# Dữ liệu 5 test cases
$testCases = @(
    @{
        ID = "TC-AUTH-001"
        Req = "FR-01"
        Name = "Đăng nhập thành công với tài khoản sinh viên"
        Steps = "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
        Expected = "Chuyển hướng đến /student/Index và hiển thị dashboard sinh viên"
        Tool = "Playwright"
    },
    @{
        ID = "TC-AUTH-002"
        Req = "FR-01"
        Name = "Đăng nhập thành công với tài khoản giảng viên"
        Steps = "1. Mở trang đăng nhập`n2. Nhập email: teacher@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
        Expected = "Chuyển hướng đến /teacher/Index và hiển thị dashboard giảng viên"
        Tool = "Playwright"
    },
    @{
        ID = "TC-AUTH-003"
        Req = "FR-01"
        Name = "Đăng nhập thành công với tài khoản admin"
        Steps = "1. Mở trang đăng nhập`n2. Nhập email: admin@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
        Expected = "Chuyển hướng đến /dashboard và hiển thị menu quản trị"
        Tool = "Playwright"
    },
    @{
        ID = "TC-AUTH-004"
        Req = "FR-01"
        Name = "Đăng nhập thất bại với email sai"
        Steps = "1. Mở trang đăng nhập`n2. Nhập email: notexist@hcmute.edu.vn`n3. Nhập mật khẩu: 123456`n4. Click nút Đăng nhập"
        Expected = "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login"
        Tool = "Playwright"
    },
    @{
        ID = "TC-AUTH-005"
        Req = "FR-01"
        Name = "Đăng nhập thất bại với mật khẩu sai"
        Steps = "1. Mở trang đăng nhập`n2. Nhập email: student@hcmute.edu.vn`n3. Nhập mật khẩu: wrongpassword123`n4. Click nút Đăng nhập"
        Expected = "Hiển thị thông báo lỗi 'Email hoặc mật khẩu không chính xác', vẫn ở trang login"
        Tool = "Playwright"
    }
)

# Thêm vào từ dòng 91
$startRow = 91

for ($i = 0; $i -lt $testCases.Count; $i++) {
    $row = $startRow + $i
    $tc = $testCases[$i]
    
    # Cột 1: ID
    $ws.Cells.Item($row, 1) = $tc.ID
    
    # Cột 2: Requirement
    $ws.Cells.Item($row, 2) = $tc.Req
    
    # Cột 3: Tên test case
    $ws.Cells.Item($row, 3) = $tc.Name
    
    # Cột 4: Các bước thực hiện
    $ws.Cells.Item($row, 4) = $tc.Steps
    
    # Cột 5: Kết quả mong đợi
    $ws.Cells.Item($row, 5) = $tc.Expected
    
    # Cột 6: Công cụ tự động hóa
    $ws.Cells.Item($row, 6) = $tc.Tool
    
    # Format: Màu nền xanh lá nhạt, chữ đậm
    $range = $ws.Range($ws.Cells.Item($row, 1), $ws.Cells.Item($row, 6))
    $range.Interior.Color = 5287936  # Light green
    $range.Font.Bold = $true
    
    Write-Host "Added: $($tc.ID) - $($tc.Name)"
}

# Lưu và đóng
$wb.Save()
$wb.Close($false)
$excel.Quit()

# Release COM objects
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($ws) | Out-Null
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($wb) | Out-Null
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
[System.GC]::Collect()
[System.GC]::WaitForPendingFinalizers()

Write-Host "`nĐã thêm 5 test cases vào Excel file thành công!"
