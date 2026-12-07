const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const ts = require("../fe/node_modules/typescript");

// Compile the original frontend modules in memory for Node's test runner.
require.extensions[".ts"] = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const { readAttendancePosition } = require("../fe/src/lib/attendanceLocation.ts");
const { readQrImage } = require("../fe/src/lib/readQrImage.ts");
const { encodeQrV1 } = require("../fe/src/lib/qrCode.ts");
const { readSession } = require("../fe/src/lib/sessionStorage.ts");
const { createManagedUser } = require("../fe/src/lib/auth.ts");
const { previewJournals } = require("../fe/src/lib/classSheets.ts");
const { getLessonTime } = require("../fe/src/lib/portalData.ts");
const { saveAnnouncement } = require("../fe/src/lib/administration.ts");
const client = require("../fe/src/lib/axiosClient.ts").default;

function mockGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, { value, configurable: true });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original);
    else delete globalThis[name];
  });
}

for (const [id, secure, browserResult, expected] of [
  ["A01-1", false, "success", /HTTPS/],
  ["A01-2", true, "unavailable", /hỗ trợ định vị/],
  ["A01-3", true, "success", { latitude: 10.85, longitude: 106.77, accuracy: 12 }],
  ["A01-4", true, 1, /bật quyền vị trí/],
  ["A01-5", true, 3, /Chưa lấy được vị trí/],
]) {
  test("WB-" + id + " readAttendancePosition", async t => {
    mockGlobal(t, "window", { isSecureContext: secure });
    const coords = { latitude: 10.85, longitude: 106.77, accuracy: 12 };
    const getCurrentPosition = t.mock.fn((success, failure, options) => {
      assert.deepEqual(options, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
      if (browserResult === "success") success({ coords });
      else failure({ code: browserResult });
    });
    mockGlobal(t, "navigator", browserResult === "unavailable" ? {} : { geolocation: { getCurrentPosition } });
    if (expected instanceof RegExp) await assert.rejects(readAttendancePosition(), expected);
    else assert.deepEqual(await readAttendancePosition(), expected);
    assert.equal(getCurrentPosition.mock.callCount(), Number(secure && browserResult !== "unavailable"));
  });
}

function qrPixels(value) {
  const cells = value ? encodeQrV1(value) : null;
  const scale = 5;
  const rows = 29;
  const width = rows * scale;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let y = 0; y < width; y++) {
    for (let x = 0; x < width; x++) {
      if (cells?.[Math.floor(y / scale) - 4]?.[Math.floor(x / scale) - 4]) {
        const pixel = (y * width + x) * 4;
        data.fill(0, pixel, pixel + 3);
      }
    }
  }
  return { data, width, height: width };
}

for (const [id, size, fixture, expected] of [
  ["A02-1", 15 * 1024 * 1024 + 1, "oversize", /15 MB/],
  ["A02-2", 128, "bad-image", /Không mở được ảnh/],
  ["A02-3", 128, "no-canvas", /không thể đọc ảnh/],
  ["A02-4", 128, "blank", null],
  ["A02-5", 15 * 1024 * 1024, "qr", "WEB01ABC"],
]) {
  test("WB-" + id + " readQrImage", async t => {
    const create = t.mock.method(URL, "createObjectURL", () => "blob:report");
    const revoke = t.mock.method(URL, "revokeObjectURL", () => {});
    const pixels = qrPixels(fixture === "qr" ? "WEB01ABC" : null);
    mockGlobal(t, "Image", class {
      naturalWidth = pixels.width;
      naturalHeight = pixels.height;
      async decode() {
        if (fixture === "bad-image") throw new Error("Invalid fixture");
      }
    });
    mockGlobal(t, "document", {
      createElement(tag) {
        assert.equal(tag, "canvas");
        return {
          getContext: () => fixture === "no-canvas" ? null : {
            fillRect() {}, drawImage() {},
            getImageData: () => pixels,
          },
        };
      },
    });
    if (expected instanceof RegExp) await assert.rejects(readQrImage({ size }), expected);
    else assert.equal(await readQrImage({ size }), expected);
    assert.equal(create.mock.callCount(), Number(fixture !== "oversize"));
    assert.deepEqual(revoke.mock.calls.map(call => call.arguments), fixture === "oversize" ? [] : [["blob:report"]]);
  });
}

const session = { token: "fixture-token", user: { role: "student" } };
for (const [id, raw, expected, clear] of [
  ["B01-1", undefined, null, false],
  ["B01-2", null, null, false],
  ["B01-3", "{", null, true],
  ["B01-4", "null", null, false],
  ["B01-5", "{}", null, false],
  ["B01-6", '{"token":"fixture-token"}', null, false],
  ["B01-7", '{"token":"fixture-token","user":{}}', null, false],
  ["B01-8", JSON.stringify(session), session, false],
]) {
  test("WB-" + id + " readSession", t => {
    const remove = t.mock.fn();
    mockGlobal(t, "window", raw === undefined ? undefined : {
      sessionStorage: { getItem: () => raw, removeItem: remove },
    });
    assert.deepEqual(readSession(), expected);
    assert.deepEqual(remove.mock.calls.map(call => call.arguments), clear ? [["plt:auth"]] : []);
  });
}

function captureRequest(t, response) {
  const oldAdapter = client.defaults.adapter;
  const calls = [];
  client.defaults.adapter = async config => {
    calls.push(config);
    return { data: response, status: 200, statusText: "OK", headers: {}, config };
  };
  t.after(() => { client.defaults.adapter = oldAdapter; });
  return calls;
}

for (const [id, role, apiRole] of [["B02-1", "teacher", "lecturer"], ["B02-2", "student", "student"]]) {
  test("WB-" + id + " managedUserBody via createManagedUser", async t => {
    const calls = captureRequest(t, { data: { id: 99, role: apiRole } });
    const input = { userCode: "QA-99", fullName: "Tài khoản QA", role, isActive: false, email: "fixture@example.test" };
    await createManagedUser(input);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "/admin/users");
    assert.deepEqual(JSON.parse(calls[0].data), {
      email: input.email, user_code: input.userCode, name: input.fullName, role: apiRole, is_active: false,
    });
  });
}

const course = { lessons: [{ id: "42", date: "2026-12-01", room: "A101" }] };
function preview(date, topic, content) {
  return previewJournals([{ line: 7, cells: ["1", date, "A101", "2", topic, content] }], course)[0];
}

test("WB-C01-1 rowResult marks invalid rows as needing correction", () => {
  const row = preview("02/12/2026", "Chủ đề", "Nội dung");
  assert.equal(row.action, "Cần sửa");
  assert.match(row.error, /Ngày dạy không khớp/);
});
test("WB-C01-2 rowResult preserves the action and prepared value", () => {
  const row = preview("01/12/2026", "Chủ đề", "Nội dung");
  assert.equal(row.action, "Thêm mới");
  assert.equal(row.error, "");
  assert.equal(row.value.lessonId, "42");
});
test("WB-C01-3 rowResult skips an empty data row", () => {
  const row = preview("01/12/2026", "", "");
  assert.equal(row.action, "Bỏ qua");
  assert.equal(row.value, undefined);
});
test("WB-C02-1 isoDate normalizes dd/mm/yyyy", () => {
  assert.equal(preview("1/12/2026", "Chủ đề", "Nội dung").error, "");
});
test("WB-C02-2 isoDate preserves the ISO date", () => {
  assert.equal(preview("2026-12-01", "Chủ đề", "Nội dung").error, "");
});

for (const [id, startTime, endTime, expected] of [
  ["D01-1", "", "08:30", "Tiết 1–2"],
  ["D01-2", "07:00", "", "Tiết 1–2"],
  ["D01-3", "07:00", "08:30", "07:00–08:30"],
]) {
  test("WB-" + id + " getLessonTime", () => {
    assert.equal(getLessonTime({ startTime, endTime, shiftStart: 1, shiftEnd: 2 }), expected);
  });
}

for (const [id, announcementId, method, path] of [
  ["D02-1", 22, "put", "/admin/announcements/22"],
  ["D02-2", undefined, "post", "/admin/announcements"],
]) {
  test("WB-" + id + " saveAnnouncement", async t => {
    const calls = captureRequest(t, {});
    const form = { title: "Lịch bù", content: "Phòng A101", audience: "student", facultyId: null, publish: true };
    await saveAnnouncement(form, announcementId);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, method);
    assert.equal(calls[0].url, path);
    assert.deepEqual(JSON.parse(calls[0].data), form);
  });
}
