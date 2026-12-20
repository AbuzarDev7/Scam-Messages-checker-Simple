import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const script = readFileSync("site/script.js", "utf8")
  
  .split(/const \$\s*=/)[0];
const { detect, levels, merge } = Function(
  script + ";return {detect,levels,merge}",
)();
const cases = [
  ["Mubarak ho! Aap inaam jeet gaye. Fee jama karein.", "high"],
  ["آپ کا اکاؤنٹ بلاک ہو جائے گا۔ فوری اپنا پن نمبر بھیجیں۔", "high"],
  ["Ghalti se paise bhej diye, wapis bhej do.", "high"],
  ["BISP payment: install update.apk now.", "high"],
  ["Job offer: earn Rs 5000 daily. Pay a registration fee.", "high"],
  ["E-challan: urgent payment at bit.ly/fake", "medium"],
  ["Your account was credited PKR 2,000 on 10/04/2026. Txn ID: AX345.", "low"],
  ["Aap ke account mein Rs 500 jama ho gaye hain.", "low"],
  ["آپ کو 500 روپے موصول ہوئے ہیں۔", "low"],
  ["Your parcel is out for delivery.", "low"],
  ["Aap ka parcel rawana ho gaya hai.", "low"],
  ["JazzCash: You received Rs 300. https://jazzcash.com.pk", "low"],
  ["Your OTP is 123456. Do not share it with anyone.", "low"],
  ["Your OTP is 123456. Share the code with our agent.", "high"],
  ["Your parcel has been shipped. https://easypaisa-support.com.pk", "high"],
  ["ATM maintenance this Sunday.", "unclear"],
];
const rows = cases.map(([message, expected]) => ({
  message,
  expected: levels[expected],
  actual: levels[detect(message).risk],
}));
console.table(rows);
assert(rows.every((row) => row.expected === row.actual));
assert.equal(merge(detect("Hello"), { risk: "high" }).risk, "medium");
assert.equal(merge(detect("Send your PIN"), { risk: "low" }).risk, "high");
assert.equal(
  detect("Your parcel is out for delivery. https://example.org").risk,
  "medium",
);
export default rows;
