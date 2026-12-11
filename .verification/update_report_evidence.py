from pathlib import Path
import struct
import zipfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / 'BaoCao_Nhom6' / 'Nhom6_BaoCao.docx'
EVIDENCE = ROOT / '.verification' / 'evidence'
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
PIC = 'http://schemas.openxmlformats.org/drawingml/2006/picture'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
CT = 'http://schemas.openxmlformats.org/package/2006/content-types'
NS = {'w': W}

def tag(ns, name):
    return f'{{{ns}}}{name}'

def p_text(p):
    return ''.join(x.text or '' for x in p.findall('.//w:t', NS))

def set_p_text(p, text):
    ppr = p.find('w:pPr', NS)
    for child in list(p):
        if child is not ppr:
            p.remove(child)
    run = ET.SubElement(p, tag(W, 'r'))
    t = ET.SubElement(run, tag(W, 't'))
    t.text = text

def paragraph(text, style=None, center=False):
    p = ET.Element(tag(W, 'p'))
    ppr = ET.SubElement(p, tag(W, 'pPr'))
    if style:
        ps = ET.SubElement(ppr, tag(W, 'pStyle'))
        ps.set(tag(W, 'val'), style)
    if center:
        jc = ET.SubElement(ppr, tag(W, 'jc'))
        jc.set(tag(W, 'val'), 'center')
    run = ET.SubElement(p, tag(W, 'r'))
    t = ET.SubElement(run, tag(W, 't'))
    t.text = text
    return p

def add_image_paragraph(rel_id, name, png_path, image_id):
    data = png_path.read_bytes()
    width, height = struct.unpack('>II', data[16:24])
    cx = 5_700_000
    cy = round(cx * height / width)
    p = ET.Element(tag(W, 'p'))
    ppr = ET.SubElement(p, tag(W, 'pPr'))
    jc = ET.SubElement(ppr, tag(W, 'jc'))
    jc.set(tag(W, 'val'), 'center')
    drawing = ET.SubElement(ET.SubElement(p, tag(W, 'r')), tag(W, 'drawing'))
    inline = ET.SubElement(drawing, tag(WP, 'inline'))
    for key in ('distT', 'distB', 'distL', 'distR'):
        inline.set(key, '0')
    ET.SubElement(inline, tag(WP, 'extent'), {'cx': str(cx), 'cy': str(cy)})
    ET.SubElement(inline, tag(WP, 'docPr'), {'id': str(image_id), 'name': name, 'descr': name})
    frame = ET.SubElement(inline, tag(WP, 'cNvGraphicFramePr'))
    ET.SubElement(frame, tag(A, 'graphicFrameLocks'), {'noChangeAspect': '1'})
    graphic = ET.SubElement(inline, tag(A, 'graphic'))
    data_node = ET.SubElement(graphic, tag(A, 'graphicData'), {'uri': PIC})
    pic = ET.SubElement(data_node, tag(PIC, 'pic'))
    nv = ET.SubElement(pic, tag(PIC, 'nvPicPr'))
    ET.SubElement(nv, tag(PIC, 'cNvPr'), {'id': str(image_id), 'name': name})
    ET.SubElement(nv, tag(PIC, 'cNvPicPr'))
    fill = ET.SubElement(pic, tag(PIC, 'blipFill'))
    ET.SubElement(fill, tag(A, 'blip'), {tag(R, 'embed'): rel_id})
    stretch = ET.SubElement(fill, tag(A, 'stretch'))
    ET.SubElement(stretch, tag(A, 'fillRect'))
    shape = ET.SubElement(pic, tag(PIC, 'spPr'))
    xfrm = ET.SubElement(shape, tag(A, 'xfrm'))
    ET.SubElement(xfrm, tag(A, 'off'), {'x': '0', 'y': '0'})
    ET.SubElement(xfrm, tag(A, 'ext'), {'cx': str(cx), 'cy': str(cy)})
    geom = ET.SubElement(shape, tag(A, 'prstGeom'), {'prst': 'rect'})
    ET.SubElement(geom, tag(A, 'avLst'))
    return p

with zipfile.ZipFile(REPORT, 'r') as src:
    ns_events = ET.iterparse(src.open('word/document.xml'), events=('start-ns',))
    for _, (prefix, uri) in ns_events:
        ET.register_namespace(prefix or '', uri)
    document = ET.fromstring(src.read('word/document.xml'))
    rels = ET.fromstring(src.read('word/_rels/document.xml.rels'))
    content_types = ET.fromstring(src.read('[Content_Types].xml'))
    body = document.find('.//w:body', NS)

    paras = list(body.findall('w:p', NS))
    for p in paras:
        text = p_text(p)
        if text.startswith('PHPUnit đạt 33/33 test'):
            set_p_text(p, 'Lượt chạy lại ngày 07/12/2026: PHPUnit đạt 34/34 test và 282 assertions trên SQLite, gồm kiểm tra bảo mật. Node.js đạt 30/30 unit test. Playwright chạy lại 5/5 ca đăng nhập: ba vai trò hợp lệ, tài khoản sai và mật khẩu sai.')
        elif text.startswith('Attendance_W13 chạy 7 request'):
            set_p_text(p, 'Workflow GitHub Actions riêng cho repo web-attendance được tạo tại .github/workflows/web-attendance-ci.yml. Workflow cài PHP/Laravel, Node.js và Playwright; chạy các bộ kiểm thử, lưu log, ảnh kết quả và trace thành artifact. Kết quả workflow trực tuyến sẽ được ghi nhận sau khi CI hoàn tất.')

    section9 = next(i for i, node in enumerate(list(body)) if node.tag == tag(W, 'p') and p_text(node).startswith('9. Kết quả kiểm thử'))
    additions = [
        paragraph('8.1. Kiểm thử bảo mật cơ bản', 'Heading2'),
        paragraph('SecurityAuthorizationTest kiểm tra xác thực token và phân quyền API. Các ca dưới đây đều đạt trong lượt PHPUnit: thiếu bearer token bị từ chối; tài khoản sinh viên không được phép gọi API quản trị.'),
        paragraph('SEC-01 · GET /api/me · Không gửi token · Mong đợi 401 Unauthorized · Thực tế 401 · Đạt'),
        paragraph('SEC-02 · GET /api/admin/users · Không gửi token · Mong đợi 401 Unauthorized · Thực tế 401 · Đạt'),
        paragraph('SEC-03 · GET /api/admin/users · Token sinh viên · Mong đợi 403 Forbidden · Thực tế 403 · Đạt'),
        paragraph('8.2. Ảnh kết quả chạy kiểm thử', 'Heading2'),
    ]
    image_specs = [
        ('phpunit-output.txt', 'phpunit-results.png', 'Hình 8.1. Kết quả PHPUnit: 34 test, 282 assertions'),
        ('node-output.txt', 'node-results.png', 'Hình 8.2. Kết quả kiểm thử Node.js: 30/30 đạt'),
        ('playwright-output.txt', 'playwright-results.png', 'Hình 8.3. Kết quả Playwright: 5/5 đạt'),
    ]
    rel_ns = '{' + PKG + '}'
    existing_ids = {item.get('Id') for item in rels}
    next_id = 1
    image_id_counter = 900
    for offset, (log_name, image_name, caption) in enumerate(image_specs):
        rel_id = f'rIdCiEvidence{offset + 1}'
        while rel_id in existing_ids:
            next_id += 1
            rel_id = f'rIdCiEvidence{next_id}'
        existing_ids.add(rel_id)
        ET.SubElement(rels, rel_ns + 'Relationship', {
            'Id': rel_id,
            'Type': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
            'Target': f'media/{image_name}',
        })
        additions.append(paragraph(caption))
        additions.append(add_image_paragraph(rel_id, image_name, EVIDENCE / image_name, image_id_counter))
        image_id_counter += 1

    for node in reversed(additions):
        body.insert(section9, node)
    if not any(node.tag == tag(CT, 'Default') and node.get('Extension') == 'png' for node in content_types):
        ET.SubElement(content_types, tag(CT, 'Default'), {'Extension': 'png', 'ContentType': 'image/png'})

    temp = REPORT.with_suffix('.updated.docx')
    with zipfile.ZipFile(temp, 'w', zipfile.ZIP_DEFLATED) as dst:
        for item in src.infolist():
            if item.filename == 'word/document.xml':
                data = ET.tostring(document, encoding='utf-8', xml_declaration=True)
            elif item.filename == 'word/_rels/document.xml.rels':
                data = ET.tostring(rels, encoding='utf-8', xml_declaration=True)
            elif item.filename == '[Content_Types].xml':
                data = ET.tostring(content_types, encoding='utf-8', xml_declaration=True)
            else:
                data = src.read(item.filename)
            dst.writestr(item, data)
        for _, image_name, _ in image_specs:
            dst.write(EVIDENCE / image_name, f'word/media/{image_name}')
temp.replace(REPORT)
print('Updated', REPORT)
