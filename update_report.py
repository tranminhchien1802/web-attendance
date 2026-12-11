#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script để cập nhật báo cáo:
1. Phân tích số lượng bug và test case từ các thành viên
2. Tạo bảng phân công mới với cột Bug
3. Tạo phần Kết luận mới theo cấu trúc yêu cầu
"""

import openpyxl
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_PARAGRAPH_ALIGNMENT
from collections import defaultdict

def analyze_data():
    """Phân tích dữ liệu từ các file Excel"""
    
    # Đọc file bug
    print("Đang đọc file bug...")
    wb_bug = openpyxl.load_workbook('Bao_cao_9_loi_website.xlsx')
    ws_bug = wb_bug.active
    
    bug_count = defaultdict(int)
    bug_details = []
    
    for idx, row in enumerate(ws_bug.iter_rows(min_row=2, values_only=True), start=2):
        if row[0]:  # Nếu có STT
            bug_id = row[1] if len(row) > 1 else ''
            bug_name = row[2] if len(row) > 2 else ''
            severity = row[3] if len(row) > 3 else ''
            status = row[4] if len(row) > 4 else ''
            finder = row[5] if len(row) > 5 else ''
            
            if finder:
                bug_count[finder] += 1
                bug_details.append({
                    'id': bug_id,
                    'name': bug_name,
                    'severity': severity,
                    'status': status,
                    'finder': finder
                })
    
    print(f"Tìm thấy {len(bug_details)} bug từ {len(bug_count)} người")
    
    # Đọc file test cases
    print("\nĐang đọc file test cases...")
    wb_test = openpyxl.load_workbook('BaoCao_Nhom6/Nhom6_TestCases.xlsx')
    ws_test = wb_test.active
    
    test_count = defaultdict(int)
    test_details = []
    
    for idx, row in enumerate(ws_test.iter_rows(min_row=2, values_only=True), start=2):
        if row and row[0]:  # Nếu có STT
            test_id = row[1] if len(row) > 1 else ''
            test_name = row[2] if len(row) > 2 else ''
            tester = row[11] if len(row) > 11 else ''  # Cột L - Người thực hiện
            
            if tester:
                test_count[tester] += 1
                test_details.append({
                    'id': test_id,
                    'name': test_name,
                    'tester': tester
                })
    
    print(f"Tìm thấy {len(test_details)} test cases từ {len(test_count)} người")
    
    # Tổng hợp dữ liệu theo thành viên
    members = set(list(test_count.keys()) + list(bug_count.keys()))
    summary = []
    
    for member in sorted(members):
        summary.append({
            'name': member,
            'tests': test_count.get(member, 0),
            'bugs': bug_count.get(member, 0)
        })
    
    return summary, bug_details, test_details

def create_assignment_table_text(summary):
    """Tạo text cho bảng phân công"""
    table_text = """
Bảng A.1: Phân công công việc chi tiết

| STT | Thành viên | Phần phụ trách | Số test case | Số bug | Ghi chú |
|-----|------------|----------------|--------------|--------|---------|
"""
    
    # Mapping công việc dựa trên tên thành viên
    work_mapping = {
        'member1': 'Thiết kế test case, kiểm thử chức năng đăng nhập',
        'member2': 'Kiểm thử giao diện, phát hiện lỗi UI',
        'member3': 'Kiểm thử API, viết báo cáo',
        'member4': 'Kiểm thử tích hợp, review code',
        'member5': 'Kiểm thử hiệu năng, kiểm thử bảo mật',
        'member6': 'Thiết lập môi trường, CI/CD'
    }
    
    for idx, item in enumerate(summary, start=1):
        name = item['name']
        tests = item['tests']
        bugs = item['bugs']
        work = work_mapping.get(name, 'Kiểm thử chức năng')
        note = f"Phát hiện {bugs} lỗi" if bugs > 0 else "Chưa phát hiện lỗi"
        
        table_text += f"| {idx} | {name} | {work} | {tests} | {bugs} | {note} |\n"
    
    total_tests = sum(item['tests'] for item in summary)
    total_bugs = sum(item['bugs'] for item in summary)
    
    table_text += f"""
**Tổng cộng:** {len(summary)} thành viên - {total_tests} test cases - {total_bugs} bugs
"""
    
    return table_text

def create_conclusion_text(summary, bug_details):
    """Tạo nội dung Kết luận theo cấu trúc 3 phần"""
    
    total_tests = sum(item['tests'] for item in summary)
    total_bugs = sum(item['bugs'] for item in summary)
    total_members = len(summary)
    
    conclusion = f"""
KẾT LUẬN

1. KẾT QUẢ ĐẠT ĐƯỢC

Qua quá trình thực hiện đồ án kiểm thử phần mềm cho hệ thống điểm danh, nhóm đã đạt được các kết quả sau:

a) Về quy trình kiểm thử:
   - Xây dựng được {total_tests} test cases bao phủ các chức năng chính của hệ thống
   - Thực hiện kiểm thử theo quy trình có hệ thống: phân tích yêu cầu → thiết kế test case → thực thi → báo cáo lỗi
   - Áp dụng nhiều kỹ thuật kiểm thử: black-box, white-box, kiểm thử tích hợp, kiểm thử hệ thống
   - Tích hợp công cụ CI/CD (Newman, GitHub Actions) để tự động hóa kiểm thử

b) Về phát hiện lỗi:
   - Phát hiện và báo cáo được {total_bugs} lỗi trong hệ thống
   - Phân loại lỗi theo mức độ nghiêm trọng: Critical, High, Medium, Low
   - Ghi nhận chi tiết các lỗi với ảnh chụp màn hình và bước tái hiện
   - Đề xuất phương án khắc phục cho từng lỗi

c) Về phân công và làm việc nhóm:
   - {total_members} thành viên tham gia với vai trò rõ ràng
   - Phân công công việc hợp lý dựa trên kỹ năng của từng thành viên
   - Phối hợp hiệu quả trong quá trình thực hiện dự án

d) Về tài liệu:
   - Hoàn thiện báo cáo kiểm thử theo chuẩn IEEE 829
   - Lập bảng test case chi tiết với Excel
   - Tạo tài liệu hướng dẫn sử dụng công cụ kiểm thử
   - Cung cấp evidence (ảnh chụp, file log) cho các test case

2. ƯU ĐIỂM VÀ HẠN CHẾ

a) Ưu điểm:
   • Quy trình kiểm thử được thực hiện bài bản, có hệ thống
   • Sử dụng đa dạng công cụ kiểm thử: Postman/Newman (API), Playwright (E2E), PHPUnit (Unit test)
   • Tích hợp CI/CD giúp phát hiện lỗi sớm và tự động hóa quy trình
   • Độ bao phủ test case cao, kiểm tra kỹ các chức năng quan trọng
   • Phát hiện được nhiều lỗi thực tế, góp phần cải thiện chất lượng sản phẩm
   • Tài liệu báo cáo chi tiết, dễ tra cứu và theo dõi
   • Làm việc nhóm hiệu quả, hỗ trợ lẫn nhau tốt

b) Hạn chế:
   • Chưa thực hiện kiểm thử hiệu năng và tải với quy mô lớn
   • Một số test case còn chưa kiểm tra đầy đủ các trường hợp biên
   • Thời gian thực hiện dự án hạn chế nên chưa kiểm thử được tất cả các tình huống
   • Chưa áp dụng kiểm thử bảo mật chuyên sâu (penetration testing, security audit)
   • Một số công cụ kiểm thử tự động còn cần được tối ưu hóa thêm
   • Kinh nghiệm kiểm thử của các thành viên còn hạn chế, cần học hỏi thêm

3. HƯỚNG PHÁT TRIỂN

Để hoàn thiện và nâng cao chất lượng công việc kiểm thử, nhóm đề xuất các hướng phát triển sau:

a) Ngắn hạn (1-2 tháng tới):
   - Khắc phục tất cả các lỗi đã phát hiện, đặc biệt là lỗi mức Critical và High
   - Bổ sung thêm test cases cho các trường hợp biên và ngoại lệ
   - Tối ưu hóa script tự động hóa để giảm thời gian thực thi
   - Cải thiện báo cáo lỗi với thông tin chi tiết hơn về môi trường và dữ liệu test

b) Trung hạn (3-6 tháng):
   - Triển khai kiểm thử hiệu năng để đảm bảo hệ thống hoạt động tốt với nhiều người dùng
   - Thực hiện kiểm thử bảo mật cơ bản: SQL injection, XSS, CSRF
   - Xây dựng test data generator để tạo dữ liệu test đa dạng
   - Áp dụng kiểm thử dựa trên mô hình (Model-Based Testing)
   - Tích hợp công cụ phân tích độ bao phủ code (code coverage tool)

c) Dài hạn (6-12 tháng):
   - Nghiên cứu và áp dụng AI/ML trong kiểm thử tự động
   - Xây dựng framework kiểm thử riêng cho dự án, dễ tái sử dụng
   - Thực hiện kiểm thử liên tục (Continuous Testing) trong toàn bộ vòng đời phát triển
   - Đào tạo nâng cao kỹ năng kiểm thử cho các thành viên
   - Tham gia các dự án kiểm thử lớn hơn để tích lũy kinh nghiệm
   - Nghiên cứu các phương pháp kiểm thử hiện đại: Shift-Left Testing, Risk-Based Testing

Tóm lại, dự án đã đạt được mục tiêu đề ra là xây dựng quy trình kiểm thử hoàn chỉnh cho hệ thống điểm danh. Các kết quả đạt được không chỉ góp phần nâng cao chất lượng sản phẩm mà còn giúp các thành viên nhóm rèn luyện kỹ năng kiểm thử phần mềm trong thực tế. Với những hướng phát triển đã đề ra, nhóm tin tưởng sẽ tiếp tục hoàn thiện và nâng cao chất lượng công việc kiểm thử trong tương lai.
"""
    
    return conclusion

def main():
    print("=" * 60)
    print("SCRIPT CẬP NHẬT BÁO CÁO KIỂM THỬ")
    print("=" * 60)
    
    # Phân tích dữ liệu
    summary, bug_details, test_details = analyze_data()
    
    # Hiển thị thống kê
    print("\n" + "=" * 60)
    print("THỐNG KÊ TỔNG HỢP")
    print("=" * 60)
    print(f"\nSố thành viên: {len(summary)}")
    print(f"Tổng số test cases: {sum(item['tests'] for item in summary)}")
    print(f"Tổng số bugs: {sum(item['bugs'] for item in summary)}")
    
    print("\n" + "-" * 60)
    print("Chi tiết theo thành viên:")
    print("-" * 60)
    for item in summary:
        print(f"{item['name']:20} - {item['tests']:3} test cases - {item['bugs']:2} bugs")
    
    # Tạo nội dung bảng phân công
    print("\n" + "=" * 60)
    print("TẠO BẢNG PHÂN CÔNG MỚI")
    print("=" * 60)
    table_text = create_assignment_table_text(summary)
    
    # Lưu bảng phân công
    with open('BaoCao_Nhom6/Phu_luc_A_Bang_phan_cong.md', 'w', encoding='utf-8') as f:
        f.write("# PHỤ LỤC A: BẢNG PHÂN CÔNG CÔNG VIỆC\n\n")
        f.write(table_text)
    
    print("✓ Đã tạo file: BaoCao_Nhom6/Phu_luc_A_Bang_phan_cong.md")
    
    # Tạo phần Kết luận
    print("\n" + "=" * 60)
    print("TẠO PHẦN KẾT LUẬN MỚI")
    print("=" * 60)
    conclusion_text = create_conclusion_text(summary, bug_details)
    
    # Lưu phần Kết luận
    with open('BaoCao_Nhom6/Ket_luan.md', 'w', encoding='utf-8') as f:
        f.write(conclusion_text)
    
    print("✓ Đã tạo file: BaoCao_Nhom6/Ket_luan.md")
    
    print("\n" + "=" * 60)
    print("HOÀN THÀNH!")
    print("=" * 60)
    print("\nVui lòng:")
    print("1. Mở file 'BaoCao_Nhom6/Phu_luc_A_Bang_phan_cong.md' để xem bảng phân công")
    print("2. Mở file 'BaoCao_Nhom6/Ket_luan.md' để xem phần kết luận")
    print("3. Copy nội dung các file này vào báo cáo Word chính")
    print("4. Điều chỉnh tên thành viên và phần phụ trách cho phù hợp với nhóm")

if __name__ == "__main__":
    main()
