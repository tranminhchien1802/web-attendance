const ExcelJS = require('exceljs');

async function createExcel() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Test Cases');

  // Define columns
  sheet.columns = [
    { header: 'STT', key: 'stt', width: 6 },
    { header: 'Mã TC', key: 'ma', width: 15 },
    { header: 'Tên Test Case', key: 'ten', width: 45 },
    { header: 'Yêu cầu (REQ)', key: 'req', width: 12 },
    { header: 'Mô tả', key: 'mota', width: 50 },
    { header: 'Loại test', key: 'loai', width: 12 },
    { header: 'Điều kiện tiên quyết', key: 'dieukien', width: 35 },
    { header: 'Các bước thực hiện', key: 'buoc', width: 55 },
    { header: 'Kết quả mong đợi', key: 'ketqua', width: 55 },
    { header: 'Độ ưu tiên', key: 'uutien', width: 12 },
    { header: 'Tự động hóa', key: 'tudong', width: 12 },
    { header: 'Lý do tự động hóa', key: 'lydo', width: 50 }
  ];

  // Add data rows
  const testCases = [
    {
      stt: 1,
      ma: 'TC-AUTH-001',
      ten: 'Đăng nhập thành công với tài khoản sinh viên',
      req: 'FR-01',
      mota: 'Kiểm tra đăng nhập với email và mật khẩu hợp lệ của sinh viên',
      loai: 'Functional',
      dieukien: '- Hệ thống đang chạy\n- DB có tài khoản: student@hcmute.edu.vn / 123456',
      buoc: '1. Truy cập http://localhost:3000/login\n2. Nhập email: student@hcmute.edu.vn\n3. Nhập password: 123456\n4. Click nút Đăng nhập',
      ketqua: '- Redirect đến /student/Index\n- Hiển thị dashboard sinh viên\n- Navbar hiển thị menu sinh viên\n- Token được lưu trong localStorage',
      uutien: 'Cao',
      tudong: 'CÓ',
      lydo: 'Critical path, chạy lại mỗi lần release, test nhiều vai trò'
    },
    {
      stt: 2,
      ma: 'TC-AUTH-002',
      ten: 'Đăng nhập thành công với tài khoản giảng viên',
      req: 'FR-01',
      mota: 'Kiểm tra đăng nhập với tài khoản giảng viên',
      loai: 'Functional',
      dieukien: '- Hệ thống đang chạy\n- DB có tài khoản: teacher@hcmute.edu.vn / 123456',
      buoc: '1. Truy cập http://localhost:3000/login\n2. Nhập email: teacher@hcmute.edu.vn\n3. Nhập password: 123456\n4. Click nút Đăng nhập',
      ketqua: '- Redirect đến /teacher/Index\n- Hiển thị dashboard giảng viên\n- Menu hiển thị: Lịch dạy, Lớp phụ trách, Công cụ',
      uutien: 'Cao',
      tudong: 'CÓ',
      lydo: 'Critical path, test routing theo vai trò'
    },
    {
      stt: 3,
      ma: 'TC-AUTH-003',
      ten: 'Đăng nhập thành công với tài khoản admin',
      req: 'FR-01',
      mota: 'Kiểm tra đăng nhập với tài khoản quản trị viên',
      loai: 'Functional',
      dieukien: '- Hệ thống đang chạy\n- DB có tài khoản: admin@hcmute.edu.vn / 123456',
      buoc: '1. Truy cập http://localhost:3000/login\n2. Nhập email: admin@hcmute.edu.vn\n3. Nhập password: 123456\n4. Click nút Đăng nhập',
      ketqua: '- Redirect đến /dashboard\n- Hiển thị dashboard admin\n- Menu admin: Quản lý người dùng, lớp học, khoa',
      uutien: 'Cao',
      tudong: 'CÓ',
      lydo: 'Critical path, test quyền admin'
    },
    {
      stt: 4,
      ma: 'TC-AUTH-004',
      ten: 'Đăng nhập thất bại với email sai',
      req: 'FR-01',
      mota: 'Kiểm tra xử lý lỗi khi email không tồn tại',
      loai: 'Negative',
      dieukien: '- Hệ thống đang chạy',
      buoc: '1. Truy cập http://localhost:3000/login\n2. Nhập email: notexist@hcmute.edu.vn\n3. Nhập password: 123456\n4. Click nút Đăng nhập',
      ketqua: '- Không chuyển trang\n- Hiển thị lỗi: Email/Mã số hoặc mật khẩu không chính xác\n- Form giữ nguyên giá trị email đã nhập',
      uutien: 'Cao',
      tudong: 'CÓ',
      lydo: 'Test security validation, chạy lại thường xuyên'
    },
    {
      stt: 5,
      ma: 'TC-AUTH-005',
      ten: 'Đăng nhập thất bại với mật khẩu sai',
      req: 'FR-01',
      mota: 'Kiểm tra xử lý lỗi khi nhập sai mật khẩu',
      loai: 'Negative',
      dieukien: '- Hệ thống đang chạy\n- DB có tài khoản: student@hcmute.edu.vn',
      buoc: '1. Truy cập http://localhost:3000/login\n2. Nhập email: student@hcmute.edu.vn\n3. Nhập password sai: wrongpassword\n4. Click nút Đăng nhập',
      ketqua: '- Không chuyển trang\n- Hiển thị lỗi màu đỏ\n- Email input giữ nguyên giá trị',
      uutien: 'Cao',
      tudong: 'CÓ',
      lydo: 'Test security critical, cần verify validation'
    },
    {
      stt: 6,
      ma: 'TC-AUTH-006',
      ten: 'Đăng nhập với tài khoản bị vô hiệu hóa',
      req: 'FR-01',
      mota: 'Kiểm tra không cho phép đăng nhập tài khoản is_active = false',
      loai: 'Negative',
      dieukien: '- DB có tài khoản với is_active = 0',
      buoc: '1. Admin vô hiệu hóa tài khoản\n2. Truy cập trang login\n3. Nhập thông tin\n4. Click Đăng nhập',
      ketqua: '- Không chuyển trang\n- Hiển thị lỗi: Tài khoản bị vô hiệu hóa\n- HTTP status 403',
      uutien: 'Trung bình',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 7,
      ma: 'TC-AUTH-007',
      ten: 'Hiển thị/ẩn mật khẩu khi click icon mắt',
      req: 'FR-01',
      mota: 'Kiểm tra toggle hiển thị mật khẩu',
      loai: 'UI/UX',
      dieukien: '- Truy cập trang login',
      buoc: '1. Nhập mật khẩu\n2. Click icon Eye\n3. Kiểm tra input type\n4. Click lại icon EyeOff',
      ketqua: '- Input type=password → type=text → type=password\n- Icon chuyển đổi Eye ↔ EyeOff',
      uutien: 'Thấp',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 8,
      ma: 'TC-AUTH-008',
      ten: 'Điền tự động tài khoản demo sinh viên',
      req: 'FR-01',
      mota: 'Kiểm tra nút Demo sinh viên tự động điền form',
      loai: 'UI/UX',
      dieukien: '- Truy cập trang login',
      buoc: '1. Click nút Demo sinh viên\n2. Kiểm tra giá trị trong form',
      ketqua: '- Email tự động điền: student@hcmute.edu.vn\n- Password tự động điền: 123456\n- Hiển thị notice màu xanh',
      uutien: 'Thấp',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 9,
      ma: 'TC-AUTH-009',
      ten: 'Đăng xuất thành công',
      req: 'FR-01',
      mota: 'Kiểm tra chức năng đăng xuất',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập với bất kỳ tài khoản nào',
      buoc: '1. Click menu user\n2. Click nút Đăng xuất\n3. Kiểm tra redirect',
      ketqua: '- Redirect về /login\n- Token bị xóa\n- Không thể truy cập trang cần authentication',
      uutien: 'Cao',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 10,
      ma: 'TC-AUTH-010',
      ten: 'Đổi mật khẩu thành công',
      req: 'FR-01',
      mota: 'Kiểm tra đổi mật khẩu cá nhân',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập\n- Có mật khẩu hiện tại: 123456',
      buoc: '1. Vào trang Đổi mật khẩu\n2. Nhập mật khẩu hiện tại\n3. Nhập mật khẩu mới\n4. Click Lưu',
      ketqua: '- Hiển thị: Đổi mật khẩu thành công\n- Đăng nhập lại với mật khẩu mới thành công',
      uutien: 'Trung bình',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 11,
      ma: 'TC-STUDENT-001',
      ten: 'Sinh viên xem lịch học tuần',
      req: 'FR-04',
      mota: 'Kiểm tra hiển thị thời khóa biểu sinh viên',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập sinh viên\n- DB có dữ liệu lịch học',
      buoc: '1. Click menu Lịch học\n2. Kiểm tra giao diện lịch',
      ketqua: '- Hiển thị trang /student/schedule\n- Lịch hiển thị theo tuần\n- Các buổi học hiển thị đầy đủ',
      uutien: 'Trung bình',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 12,
      ma: 'TC-STUDENT-002',
      ten: 'Sinh viên xem lịch sử điểm danh',
      req: 'FR-07',
      mota: 'Kiểm tra xem danh sách các buổi học đã/chưa điểm danh',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập sinh viên\n- DB có dữ liệu điểm danh',
      buoc: '1. Click menu Điểm danh\n2. Kiểm tra danh sách',
      ketqua: '- Hiển thị trang /student/attendance\n- Danh sách buổi học với trạng thái\n- Có filter',
      uutien: 'Trung bình',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 13,
      ma: 'TC-STUDENT-003',
      ten: 'Sinh viên quét QR điểm danh thành công',
      req: 'FR-08',
      mota: 'Kiểm tra chức năng quét QR code để điểm danh',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập sinh viên\n- GV đã mở QR điểm danh',
      buoc: '1. Vào trang điểm danh\n2. Click Quét mã QR\n3. Cho phép camera\n4. Quét QR code',
      ketqua: '- Camera mở và quét QR\n- Hiển thị: Điểm danh thành công\n- Backend ghi log',
      uutien: 'Cao',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 14,
      ma: 'TC-STUDENT-004',
      ten: 'Sinh viên xem thông báo chung',
      req: 'FR-12',
      mota: 'Kiểm tra xem danh sách thông báo từ nhà trường',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập sinh viên\n- DB có dữ liệu announcements',
      buoc: '1. Vào Dashboard\n2. Xem mục Thông báo',
      ketqua: '- Hiển thị danh sách thông báo\n- Có tiêu đề, nội dung, ngày đăng\n- Click xem chi tiết',
      uutien: 'Thấp',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 15,
      ma: 'TC-TEACHER-001',
      ten: 'Giảng viên xem danh sách lớp phụ trách',
      req: 'FR-05',
      mota: 'Kiểm tra xem lớp được phân công giảng dạy',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập giảng viên\n- DB có dữ liệu lớp học',
      buoc: '1. Click menu Lớp phụ trách\n2. Kiểm tra danh sách',
      ketqua: '- Hiển thị trang /teacher/classes\n- Danh sách lớp dạng grid cards\n- Có search và filter',
      uutien: 'Trung bình',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 16,
      ma: 'TC-TEACHER-002',
      ten: 'Giảng viên tìm kiếm lớp học',
      req: 'FR-05',
      mota: 'Kiểm tra chức năng search và filter lớp',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập giảng viên\n- Có ít nhất 5 lớp học',
      buoc: '1. Vào Lớp phụ trách\n2. Nhập từ khóa search\n3. Chọn filter Khoa',
      ketqua: '- Kết quả search đúng\n- Filter Khoa đúng\n- Hiển thị số lượng lớp',
      uutien: 'Trung bình',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 17,
      ma: 'TC-TEACHER-003',
      ten: 'Giảng viên mở QR điểm danh',
      req: 'FR-09',
      mota: 'Kiểm tra tạo và hiển thị QR code cho buổi học',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập giảng viên\n- Có buổi học sắp diễn ra',
      buoc: '1. Click vào buổi học\n2. Click Mở điểm danh QR\n3. Kiểm tra hiển thị',
      ketqua: '- Hiển thị popup QR code lớn\n- Có countdown timer\n- Nút Đóng QR',
      uutien: 'Cao',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 18,
      ma: 'TC-TEACHER-004',
      ten: 'Giảng viên lưu điểm danh thủ công',
      req: 'FR-06',
      mota: 'Kiểm tra chỉnh sửa điểm danh cho từng sinh viên',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập giảng viên\n- Vào chi tiết lớp học',
      buoc: '1. Click tab Điểm danh\n2. Chọn buổi học\n3. Tick/Untick checkbox\n4. Click Lưu',
      ketqua: '- Danh sách SV với checkbox\n- Lưu thành công\n- Backend cập nhật',
      uutien: 'Cao',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 19,
      ma: 'TC-ADMIN-001',
      ten: 'Admin tạo người dùng mới',
      req: 'FR-14',
      mota: 'Kiểm tra thêm tài khoản sinh viên/giảng viên',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập admin',
      buoc: '1. Vào Quản lý người dùng\n2. Click Thêm người dùng\n3. Nhập thông tin\n4. Click Lưu',
      ketqua: '- Form tạo người dùng\n- Người dùng mới xuất hiện\n- Mật khẩu mặc định: 123456',
      uutien: 'Cao',
      tudong: 'KHÔNG',
      lydo: ''
    },
    {
      stt: 20,
      ma: 'TC-ADMIN-002',
      ten: 'Admin tạo lớp học phần và phân công giảng viên',
      req: 'FR-15',
      mota: 'Kiểm tra tạo lớp học và gán giảng viên phụ trách',
      loai: 'Functional',
      dieukien: '- Đã đăng nhập admin\n- DB có môn học và GV',
      buoc: '1. Vào Quản lý lớp học\n2. Click Tạo lớp mới\n3. Nhập thông tin\n4. Click Lưu',
      ketqua: '- Form tạo lớp\n- Lớp mới xuất hiện\n- GV nhìn thấy lớp',
      uutien: 'Cao',
      tudong: 'KHÔNG',
      lydo: ''
    }
  ];

  testCases.forEach(tc => sheet.addRow(tc));

  // Style header row
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0070C0' }
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  headerRow.height = 30;

  // Style data rows
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      row.alignment = { vertical: 'top', wrapText: true };
      row.height = 80;

      // Highlight automated tests in green
      const tudongCell = row.getCell('tudong');
      if (tudongCell.value === 'CÓ') {
        tudongCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF92D050' }
        };
        tudongCell.font = { bold: true, size: 11 };
      }
    }

    // Add borders to all cells
    row.eachCell(cell => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF000000' } },
        left: { style: 'thin', color: { argb: 'FF000000' } },
        bottom: { style: 'thin', color: { argb: 'FF000000' } },
        right: { style: 'thin', color: { argb: 'FF000000' } }
      };
    });
  });

  // Save file
  await workbook.xlsx.writeFile('../DANH_SACH_TEST_CASES.xlsx');
  console.log('✅ File Excel đã được tạo thành công: DANH_SACH_TEST_CASES.xlsx');
}

createExcel().catch(err => {
  console.error('❌ Lỗi:', err.message);
  process.exit(1);
});
