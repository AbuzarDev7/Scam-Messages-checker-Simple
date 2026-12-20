const config = {
  domains: ["jazzcash.com.pk", "easypaisa.com.pk"],
  senders: [], // Owner: fill only with sender IDs published on official company websites.
  shorteners: [
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "shorturl.at",
    "cutt.ly",
    "is.gd",
    "rb.gy",
    "ow.ly",
    "goo.gl",
    "rebrand.ly",
    "s.id",
    "t.ly",
  ],
};
const levels = {
  high: "High risk",
  medium: "Suspicious",
  low: "Likely genuine",
  unclear: "Not enough information",
};
function linksIn(text) {
  const matches =
    text.match(
      /(?:https?:\/\/|www\.)[^\s<>"،۔]+|(?:[\p{L}\d_-]+\.)+[\p{L}][\p{L}\d-]{1,}(?:[\/:?@#][^\s<>"،۔]*)?/gu,
    ) || [];
  return matches.map((raw) => {
    try {
      return new URL(
        (/^https?:/.test(raw) ? "" : "https://") +
          raw.replace(/[.,!;:)\]]+$/, ""),
      ).hostname;
    } catch {
      return "";
    }
  });
}
function lookalike(host) {
  const flat = host
    .replace(/[^a-z0-9]/g, "")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/5/g, "s");
  const nearBrand = config.domains.some((domain) => {
    const brand = domain.split(".")[0];
    if (brand.length < 6) return false;
    return host.split(".").some((label) => {
      const word = label.replace(/-/g, "");
      if (Math.abs(word.length - brand.length) > 1) return false;
      const i = [...brand].findIndex((ch, n) => ch !== word[n]);
      if (i < 0) return true;
      return (
        brand.slice(i + 1) === word.slice(i + 1) ||
        brand.slice(i) === word.slice(i + 1) ||
        brand.slice(i + 1) === word.slice(i) ||
        (brand.slice(i, i + 2) === word[i + 1] + word[i] &&
          brand.slice(i + 2) === word.slice(i + 2))
      );
    });
  });
  return (
    nearBrand ||
    /j[a4]z+s?cash|jaz+ca[s5]h|e[a4]s[yi]p[a4][iy]s[a4]|easypay|bisp|meezan|bankalfalah|hbl|ublbank|pakistanpost|echallan|xn--/.test(
      flat,
    ) ||
    host.includes("xn--") ||
    config.domains.some((d) => flat.includes(d.split(".")[0]))
  );
}
function detect(message, sender = "") {
  const text = message
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, "")
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
    .replace(/\s+/g, " ")
    .trim();
  const warnings = [],
    good = [];
  let score = 0;
  function warn(why, points = 1) {
    warnings.push(why);
    score += points;
  }
  const links = linksIn(text),
    unknown = links.filter((h) => !config.domains.includes(h));
  if (
    unknown.some((h) =>
      config.shorteners.some((d) => h === d || h.endsWith("." + d)),
    )
  )
    warn("A shortened link hides the destination.", 2);
  if (unknown.some(lookalike) || /https?:\/\/[^\s/]+@/.test(text))
    warn("A link looks like an imitation of an official website.", 4);
  if (unknown.length && !warnings.length)
    warn("A link is not on the official domain list.");
  if (links.length && !unknown.length)
    good.push("All link domains match the official list exactly.");
  if (
    sender.trim() &&
    config.senders.some(
      (id) => id.toLowerCase() === sender.trim().toLowerCase(),
    )
  )
    good.push("The sender matches a listed ID, but names can be copied.");
  const caution =
    /(?:never|do not|don['’]?t|not to) (?:ever )?(?:share|tell|give|send|disclose)|(?:share|send) (?:na|mat|nahi) (?:kar\w*|kr\w*)?|(?:na|mat) (?:bata\w*|dena|dein|bhej\w*|share)|(?:شیئر|شئیر) نہ کریں|نہ (?:دیں|بتائیں|بھیجیں|کریں)|مت بتا/;
  const active = text.replace(new RegExp(caution.source, "g"), " ");
  const secret =
    /\b(?:o[ .-]?t[ .-]?p|m?pin|cnic|password|passcode|(?:verification |security )?code)\b|او ٹی پی|کوڈ|پن نمبر|شناختی کارڈ|پاس ورڈ/;
  const request =
    /\b(?:share|send|tell|give|forward|reply|provide|enter|confirm|submit|disclose|text us|type|need your|what is your|bata\w*|bhej\w*|dein|do mujhe|likh\w*|dena|dedo|mujhe do|pass on|relay|read out|kya hai|chahiye)\b|شیئر|شئیر|بتائیں|بتاؤ|بھیج|فراہم|درج کر|دیں/;
  const otp =
    /\botp\b|one.time (?:password|code)|verification code|او ٹی پی|تصدیقی کوڈ/.test(
      text,
    );
  const prize =
    /prize|lottery|jackpot|you(?:'ve| have)? won|winner|reward|lucky draw|ina+m|ena+m|jeet|jeeta|مبارک ہو|انعام|جیت|لاٹری/.test(
      text,
    );
  const fee =
    /\b(?:fee[s]?|advance|deposit|processing charge|registration charge|tax|charges jama)\b|فیس|ایڈوانس|ٹیکس/.test(
      text,
    );
  const urgent =
    /urgent|immediate|right now|act now|hurry|last chance|within \d+ min|for[ai]n|fo+ran|jaldi|abhi|فوراً|فورا|فوری|جلدی|ابھی/.test(
      text,
    );
  const threat =
    /block(?:ed| ho| kar| kr)|suspend|deactivat|arrest|band (?:ho|kar|kr)|بلاک|بند ہو|معطل|گرفتار/.test(
      text,
    );
  const mistake =
    /by mistake|mistakenly|accidentally|wrong (?:number|account)|[gh]+al[ta]+i se|galti se|ghalti se|غلطی سے/.test(
      text,
    );
  const transfer =
    /\b(?:return|refund me|send back|wa+pis|wa+pas|wapis|pay now|pay rs|pay pkr)\b|(?:send|transfer|pay|bhej\w*) (?:me |us |the )?(?:money|cash|pkr|rs|\d|paise|pese)|(?:pais[ae]y?|pes[ae]y?|rupe\w*|raqam|rakam|money|cash|rs\.? ?[\d,]+) (?:transfer kar|bhej|send|jama (?:kar|kr))|واپس|(?:پیسے|رقم|روپے) (?:بھیج|منتقل کریں|جمع کر)|ادا کریں/.test(
      active,
    );
  const action =
    request.test(active) ||
    /click|tap |open |visit |log ?in|update your|verify |claim|call |contact |pay |download|install|register |rabta|karein|karen|karo|kro|کریں|کرو|رابطہ|کلک/.test(
      active,
    );
  if (secret.test(text) && request.test(active))
    warn("It asks for a private code, password or identity detail.", 4);
  if (prize) warn("It promises a prize or unexpected reward.", 2);
  if (fee && (prize || action || transfer || /job|task|نوکری/.test(text)))
    warn("It asks for a fee or advance payment.", prize ? 4 : 2);
  if (urgent) warn("It pressures you to act quickly.");
  if (threat) warn("It threatens a block, suspension or penalty.", 2);
  if (mistake)
    warn("The sender claims a transfer was made by mistake.", 2);
  if (transfer) warn("It asks you to send or return money.", 2);
  if (/\.apk\b/.test(text))
    warn("It mentions an Android installation file (.apk).", 4);
  if (
    /install|download.{0,30}(?:app|application)|ایپ.{0,12}(?:انسٹال|ڈاؤن لوڈ)/.test(
      text,
    )
  )
    warn("It asks you to install software.", 3);
  if (
    /call|contact|whatsapp|rabta|raabta|کال|رابطہ/.test(text) &&
    /(?:\+?92|0)3\d{9}/.test(text.replace(/[\s()-]/g, ""))
  )
    warn("It directs you to an ordinary mobile number.", 2);
  if (
    /daily earning|work from home|earn (?:rs|pkr)|part.time job|rozana kama|روزانہ کمائیں/.test(
      text,
    )
  )
    warn("It advertises an unexpected earning opportunity.", 2);
  if (action && !warnings.length)
    warn("It asks you to take action. Check the request independently.");
  const amount =
    /(?:\b(?:rs\.?|pkr)\s*[1-9][\d,]*|\d+\s*(?:rupees|روپے|pkr|rs))/.test(
      text,
    );
  const transaction =
    amount &&
    /received|credited|debited|withdrawn|transferred|sent|paid|payment|موصول|جمع ہو|منتقل ہو|ادا ہو|وصول|mil gay|mosool|mausool|jama ho|bheje gaye/.test(
      text,
    );
  const delivery =
    /out for delivery|has been (?:shipped|dispatched|delivered)|on (?:its|the) way|parcel.{0,28}(?:rawana|pohanch|aa raha)|پارسل.{0,30}(?:روانہ|پہنچ)|ڈلیور ہو/.test(
      text,
    );
  const notice =
    transaction ||
    delivery ||
    (otp && /\d{4,8}|your|aap ka|آپ کا/.test(text));
  if (notice && !action && !transfer && !prize && !threat && !mistake) {
    good.push(
      transaction
        ? "It reports a transaction with an amount."
        : delivery
          ? "It gives a parcel delivery update."
          : "It appears to deliver a one-time code.",
      "The notice asks you to do nothing.",
    );
    if (otp && caution.test(text))
      good.push("It warns you not to share the code.");
  }
  if (
    transaction &&
    /\b(?:txn|tid|trx|transaction|ref)(?:\s*(?:id|no))?[: #.-]+[a-z\d-]{4,}/.test(
      text,
    ) &&
    /\b(?:0?[1-9]|[12]\d|3[01])[-/](?:0?[1-9]|1[012])[-/]20\d\d\b/.test(
      text,
    )
  )
    good.push(
      "An amount, date and transaction reference appear together.",
    );
  if (
    (notice || text.length > 24) &&
    !urgent &&
    !threat &&
    !fee &&
    !prize
  )
    good.push("No rush, threat, prize or fee is mentioned.");
  const risk =
    score >= 4
      ? "high"
      : score
        ? "medium"
        : notice && good.length >= 3 && !unknown.length
          ? "low"
          : "unclear";
  return { risk, warnings, good };
}
function merge(result, ai) {
  if (ai?.risk === "high" || ai?.risk === "medium") {
    if (result.risk !== "high") result.risk = "medium";
    result.warnings.push("The AI check also suggests caution.");
  }
  return result;
}
const $ = (id) => document.getElementById(id),
  message = $("message"),
  sender = $("sender");
let revision = 0,
  controller;
async function aiCheck(message, sender) {
  controller = new AbortController();
  const abort = controller,
    timer = setTimeout(() => abort.abort(), 10000);
  try {
    const response = await fetch("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, sender }),
      cache: "no-store",
      signal: abort.signal,
    });
    if (!response.ok) return null;
    const a = await response.json(),
      list = (x) =>
        Array.isArray(x) &&
        x.length <= 6 &&
        x.every((s) => typeof s === "string" && s.length <= 200);
    return a &&
      Object.keys(a).length === 4 &&
      typeof a.risk === "string" &&
      Object.hasOwn(levels, a.risk) &&
      list(a.scam_signals) &&
      list(a.genuine_signals) &&
      typeof a.advice === "string" &&
      a.advice.length <= 500
      ? a
      : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
function reset() {
  revision++;
  controller?.abort();
  $("check").disabled = false;
  $("result").hidden = $("error").hidden = true;
  $("count").textContent = message.value.length + " / 3000";
}
message.oninput = sender.oninput = reset;
$("clear").onclick = () => {
  message.value = sender.value = "";
  reset();
  message.focus();
};
const examples = [
  "Mubarak ho! Aap 50,000 ka inaam jeet gaye. Abhi processing fee bhejein.",
  "Your parcel is out for delivery today.",
  "آپ کا اکاؤنٹ بلاک ہو جائے گا۔ فوری اپنا او ٹی پی بھیجیں۔",
  "Please call 0300 0000000 about your e-challan.",
];
let example = 0;
$("example").onclick = () => {
  message.value = examples[example++ % examples.length];
  sender.value = "";
  reset();
};
function render(result) {
  $("level").textContent = levels[result.risk];
  $("level").dataset.risk = result.risk;
  for (const key of ["warnings", "good"]) {
    const items = result[key];
    $(key).replaceChildren(
      ...(items.length ? items : ["None found."]).map((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        return li;
      }),
    );
  }
  $("share").hidden = result.risk !== "high";
  $("result").hidden = false;
  $("caution").textContent = document.querySelector("footer").textContent;
}
$("check").onclick = async () => {
  reset();
  const run = revision,
    text = message.value.trim();
  if (!text) {
    $("error").textContent = "Paste a message first, or try an example.";
    $("error").hidden = false;
    message.focus();
    return;
  }
  try {
    const result = detect(text, sender.value);
    render(result);
    $("aiStatus").textContent = "Checking for a second opinion…";
    $("check").disabled = true;
    $("result").focus({ preventScroll: true });
    $("result").scrollIntoView({ block: "nearest" });
    const ai = await aiCheck(text, sender.value.trim());
    if (run !== revision) return;
    render(merge(result, ai));
    $("aiStatus").textContent = ai
      ? ai.risk === "low" && result.risk !== "low"
        ? "AI check complete. The rule-based assessment still applies."
        : "AI second opinion: " + levels[ai.risk] + "."
      : "AI check is not available right now.";
  } catch {
    $("error").textContent =
      "We could not check this message. Please try again.";
    $("error").hidden = false;
  } finally {
    if (run === revision) $("check").disabled = false;
  }
};
const tips = [
  $("tip").textContent,
  "Check your wallet balance before returning money someone says they sent by mistake.",
  "Use the phone number on your bank card, not one sent in a message.",
  "Never pay a fee to collect a prize or start a job.",
  "Open your banking app directly instead of following a link in a text.",
  "Only install wallet apps from the official app store, never from a message.",
  "A familiar sender name can be copied. Check unusual requests with the company directly.",
];
function daily() {
  $("tip").textContent =
    tips[Math.floor((Date.now() + 18000000) / 86400000) % 7];
}
daily();
setInterval(daily, 60000);
function theme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("theme").setAttribute("aria-pressed", String(dark));
}
$("theme").onclick = () =>
  theme(!document.documentElement.classList.contains("dark"));
try {
  theme(matchMedia("(prefers-color-scheme: dark)").matches);
} catch {}
(async () => {
  try {
    if ("serviceWorker" in navigator)
      await navigator.serviceWorker.register("/sw.js");
  } catch {}
})();
window.addEventListener("pagehide", () => {
  message.value = sender.value = "";
  reset();
});
