import http from "k6/http";
import { check, fail, sleep } from "k6";
import { Counter } from "k6/metrics";

const base = __ENV.BASE_URL || "http://localhost:3000/api";
const completed = new Counter("completed_transfers");

export const options = {
  stages: [
    { duration: "20s", target: 20 },
    { duration: "1m", target: 20 },
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    "http_req_duration{name:confirm}": ["p(95)<3000"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate==1"],
  },
};

function post(path, body, token, name) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return http.post(`${base}${path}`, JSON.stringify(body), { headers, tags: { name } });
}

export function setup() {
  const reset = post("/test/reset", {}, null, "reset");
  if (reset.status !== 200) fail(`Reset failed: ${reset.status}`);
  const login = post("/login", { username: "customer02", password: "MiniBank02" }, null, "login");
  if (login.status !== 200 || !login.json("token")) fail(`Login failed: ${login.status}`);
  return { token: login.json("token") };
}

export default function ({ token }) {
  const draft = post("/transfers", {
    fromAccount: "1000000002", toAccount: "1000000001",
    bank: "MiniBank", amount: 1000, content: "W13 performance test",
  }, token, "create");
  // Contract status 201 is asserted separately by Newman (TC-API-08).
  const validDraft = check(draft, {
    "create returned a Draft with ID": (r) => [200, 201].includes(r.status)
      && r.json("status") === "Draft" && Boolean(r.json("id")),
  });
  if (validDraft) {
    const path = `/transfers/${draft.json("id")}`;
    const submit = post(`${path}/submit`, {}, token, "submit");
    if (check(submit, { "submit returned Waiting OTP": (r) => r.status === 200 && r.json("status") === "Waiting OTP" })) {
      const receipt = post(`${path}/confirm`, { otp: "123456" }, token, "confirm");
      if (check(receipt, {
        "confirm returned a Completed receipt": (r) => r.status === 200
          && r.json("status") === "Completed" && /^FT\d{12}$/.test(r.json("transactionId") || ""),
      })) completed.add(1);
    }
  }
  sleep(1);
}
