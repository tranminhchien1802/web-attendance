import type { Cell } from "exceljs";
import type { SheetForm, SheetRow } from "./classSheets";

function cellText(cell: Cell) {
  const value = cell.value;
  if (cell.isMerged && cell.master.address !== cell.address) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (value && typeof value === "object" && ("formula" in value || "sharedFormula" in value || "error" in value)) {
    throw new Error("Ô " + cell.address + " chứa công thức hoặc giá trị lỗi. Hãy nhập giá trị trực tiếp.");
  }
  if (typeof value === "number" && /^0+$/.test(cell.numFmt ?? "")) return String(value).padStart(cell.numFmt.length, "0");
  return cell.text.trim();
}

export async function readClassFile(file: File): Promise<SheetRow[]> {
  if (/\.csv$/i.test(file.name)) {
    const { parse } = await import("csv-parse/browser/esm/sync");
    const source = (await file.text()).replace(/^\uFEFF/, "");
    // Excel uses semicolons in some locales. Detect the separator on the table header.
    const header = source.split(/\r\n|\n|\r/).find(line => /^\s*"?(STT|Buổi)"?\s*[,;\t]/i.test(line)) ?? "";
    const delimiter = /^\s*"?(?:STT|Buổi)"?\s*([,;\t])/i.exec(header)?.[1] ?? ",";
    let lastLine = 0;
    try {
      const records: { record: string[]; info: { lines: number } }[] = parse(source, { delimiter, info: true, relax_column_count: true });
      return records.map(({ record, info }) => {
        const line = lastLine + 1;
        lastLine = info.lines;
        return { line, cells: record.map(value => value.trim()) };
      });
    } catch (error) {
      throw new Error("CSV sai định dạng ở dòng " + ((error as { lines?: number }).lines ?? lastLine + 1) + ". Kiểm tra dấu phân cách và dấu ngoặc kép.");
    }
  }
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Hãy chọn tệp .xlsx hoặc .csv.");
  const { Workbook } = await import("exceljs");
  const book = new Workbook();
  try { await book.xlsx.load(await file.arrayBuffer()); }
  catch { throw new Error("Không đọc được tệp Excel. Hãy lưu lại ở định dạng .xlsx."); }
  const sheet = book.worksheets[0];
  if (!sheet) throw new Error("Tệp không có trang tính.");
  const rows: SheetRow[] = [];
  sheet.eachRow(row => {
    const cells: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, column) => { cells[column - 1] = cellText(cell); });
    rows.push({ line: row.number, cells });
  });
  return rows;
}

export async function downloadClassForm(form: SheetForm) {
  const { Workbook } = await import("exceljs");
  const book = new Workbook();
  const sheet = book.addWorksheet("Biểu mẫu", { pageSetup: {
    paperSize: 9, orientation: form.columns.length > 5 ? "landscape" : "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    margins: { left: .25, right: .25, top: .5, bottom: .5, header: .2, footer: .2 },
  } });
  form.widths.forEach((width, index) => { sheet.getColumn(index + 1).width = width; });
  const end = form.columns.length;
  const title = sheet.addRow([form.title]);
  sheet.mergeCells(1, 1, 1, end);
  title.height = 32;
  title.getCell(1).font = { bold: true, size: 16, color: { argb: "FF302C6B" } };
  title.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
  for (const values of form.metadata) {
    const row = sheet.addRow(values);
    if (values.length >= 4 && end > 4) sheet.mergeCells(row.number, 4, row.number, end);
    row.height = 24;
    row.getCell(1).font = row.getCell(3).font = { bold: true, size: 10 };
  }
  const header = sheet.addRow(form.columns);
  header.height = 27;
  header.eachCell(cell => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF49439C" } };
    cell.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
    cell.alignment = { vertical: "middle", wrapText: true };
  });
  sheet.views = [{ state: "frozen", ySplit: header.number }];
  sheet.pageSetup.printTitlesRow = header.number + ":" + header.number;
  for (const values of form.data) {
    const row = sheet.addRow(values);
    for (let i = 1; i <= end; i++) {
      const cell = row.getCell(i);
      cell.alignment = { vertical: "top", wrapText: true };
      cell.border = { bottom: { style: "thin", color: { argb: "FFD3D7E2" } } };
    }
    for (const choice of form.choices) row.getCell(choice.column).dataValidation = {
      type: "list", allowBlank: true, formulae: ['"' + choice.values.join(",") + '"'], showErrorMessage: true, error: "Chọn giá trị trong danh sách.",
    };
  }
  sheet.pageSetup.printArea = "A1:" + sheet.getRow(sheet.rowCount).getCell(end).address;
  sheet.headerFooter.oddFooter = "&CTrang &P / &N";
  const bytes = await book.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = form.filename + ".xlsx";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
