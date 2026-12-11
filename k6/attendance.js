import http from "k6/http";
import { check, fail, sleep } from "k6";
import exec from "k6/execution";

const base = __ENV.BASE_URL || "http://127.0.0.1:3001/api";
const load = __ENV.PROFILE === "portal-load";
const metric = load ? "portal_query" : "qr_checkin";
const password = __ENV.DEMO_PASSWORD || "123456";
const reference = { latitude: 10.85, longitude: 106.77 };
const location = { ...reference, accuracy: 12 };

export const options = {
  ...(load
    ? { stages: [
      { duration: "5s", target: 10 },
      { duration: "20s", target: 10 },
      { duration: "5s", target: 0 },
    ] }
    : { vus: 1, iterations: 5 }),
  thresholds: {
    [`http_req_duration{name:${metric}}`]: ["p(95)<1500"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate==1"],
  },
};

function request(method, path, token, data, name) {
  const headers = { Accept: "application/json", "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return http.request(method, `${base}${path}`, data ? JSON.stringify(data) : null,
    { headers, tags: { name } });
}

function login(account) {
  const result = request("POST", "/login", null, { account, password }, "login");
  if (result.status !== 200 || !result.json("access_token")) fail(`Login failed for ${account}: ${result.status}`);
  return result.json("access_token");
}

function lessons(token) {
  const result = request("GET", "/portal", token, null, "fixture_portal");
  if (result.status !== 200) fail(`Fixture portal failed: ${result.status}`);
  const course = result.json("data").find((entry) => entry.code === "WEB-01");
  if (!course) fail("WEB-01 fixture missing");
  return course.lessons;
}

export function setup() {
  const student = login("student@hcmute.edu.vn");
  if (load) return { student };

  const teacher = login("teacher@hcmute.edu.vn");
  const candidates = lessons(teacher)
    .filter((lesson) => !["present", "late"].includes(lesson.records["20124001"]))
    .slice(0, 5);
  if (candidates.length !== 5) fail("QR smoke requires five unmarked WEB-01 lessons in a fresh demo database");

  for (const { id } of candidates) {
    const response = request("POST", `/portal/lessons/${id}/qr`, teacher, { duration: 2, reference }, "fixture_open");
    if (response.status !== 204) fail(`Could not open QR for lesson ${id}: ${response.status}`);
  }
  const qrByLesson = new Map(lessons(teacher).map(({ id, qr }) => [id, qr?.token]));
  const sessions = candidates.map(({ id }) => ({ id, token: qrByLesson.get(id) }));
  if (sessions.some(({ token }) => !token)) fail("Fixture QR token missing");
  return { student, teacher, sessions };
}

export default function ({ student, sessions }) {
  if (load) {
    const result = request("GET", "/portal", student, null, metric);
    check(result, {
      "portal returns WEB-01": (r) => r.status === 200
        && r.json("data").some(({ code }) => code === "WEB-01"),
    });
    sleep(1);
    return;
  }
  const session = sessions[exec.scenario.iterationInTest];
  const result = request("POST", "/portal/attendance/check-in", student,
    { token: session.token, location }, metric);
  check(result, {
    "QR check-in recorded successfully": (r) => r.status === 200 && r.json("duplicate") === false,
  });
}

export function teardown({ student, teacher, sessions }) {
  for (const { id, token } of sessions || []) {
    request("DELETE", `/portal/lessons/${id}/qr`, teacher, { token }, "fixture_close");
  }
  for (const token of [student, teacher].filter(Boolean)) {
    request("POST", "/logout", token, null, "logout");
  }
}
