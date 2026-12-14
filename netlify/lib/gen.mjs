/* Zoo Escape level generator. Server-only: answers, hints and mistake feedback never reach the browser
   until earned. Every codename gets its own animals and values, in Java or Python. */

function hash(s) { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; }
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const ANIMALS = ["Penguin", "Lemur", "Otter", "Koala", "Sloth", "Zebra", "Meerkat", "Panda", "Tapir", "Walrus", "Capybara", "Flamingo", "Gecko", "Okapi", "Wombat", "Yak", "Bison", "Camel", "Gorilla", "Llama"];
export const PTS = [100, 100, 150, 150, 200, 200];
export const HINT_COST = [0.05, 0.10, 0.20]; // per level: 1st hint 5%, then double
export const MINUTES = 25;

export function norm(code) { return String(code || "").trim().replace(/\s+/g, " ").toLowerCase(); }
const flat = (s) => String(s || "").trim().replace(/^["'`]+|["'`]+$/g, "").replace(/\s+/g, " ").toUpperCase();
const tight = (s) => String(s || "").replace(/\s+/g, "").replace(/;$/, "");
const J = (lang) => lang === "java";

/* ---------- Level 1: predict the output (conditionals) ---------- */
function L1(r, lang) {
  const animal = pick(r, ANIMALS), hunger = ri(r, 1, 12);
  const mood = hunger > 8 ? "GRUMPY" : hunger > 4 ? "HUNGRY" : "SLEEPY";
  const long = animal.length > 5, out = `${animal} is ${mood}${long ? "!" : ""}`;
  const code = J(lang) ? [
    `String animal = "${animal}";`, `int hunger = ${hunger};`, `String mood;`, ``,
    `if (hunger > 8) {`, `    mood = "GRUMPY";`, `} else if (hunger > 4) {`, `    mood = "HUNGRY";`, `} else {`, `    mood = "SLEEPY";`, `}`, ``,
    `if (animal.length() > 5) {`, `    mood = mood + "!";`, `}`,
    `System.out.println(animal + " is " + mood);`,
  ] : [
    `animal = "${animal}"`, `hunger = ${hunger}`, ``,
    `if hunger > 8:`, `    mood = "GRUMPY"`, `elif hunger > 4:`, `    mood = "HUNGRY"`, `else:`, `    mood = "SLEEPY"`, ``,
    `if len(animal) > 5:`, `    mood = mood + "!"`, ``,
    `print(animal + " is " + mood)`,
  ];
  return {
    title: "Feeding time", skill: "Conditionals", kind: "Predict the output",
    story: `The ${animal} slipped out during feeding time. The zookeeper's tablet runs this code to decide how to coax it back.`,
    task: "What does this code print?", fmt: `Type the exact line it prints (example: Giraffe is HAPPY)`,
    input: "text", code, answer: out, shown: out,
    check: (a) => flat(a) === out.toUpperCase(),
    nudge: (a) => {
      const f = flat(a);
      if (f.replace(/!$/, "") === out.toUpperCase().replace(/!$/, "")) return `So close! Count the letters in "${animal}" and check the length rule.`;
      if (f.startsWith(animal.toUpperCase())) return "Right animal, wrong mood. Only the FIRST true condition in an if / else-if chain runs.";
      return "Start at the top: write down hunger, then test each condition in order.";
    },
    hints: [
      "Only one branch of an if / else if / else runs: the first one whose condition is true.",
      `hunger is ${hunger}. Test each condition from the top and stop at the first one that is true.`,
      `Now the second if: count the letters in "${animal}" one at a time. Is that more than 5?`,
    ],
  };
}

/* ---------- Level 2: predict the output (loops + strings) ---------- */
function L2(r, lang) {
  const word = pick(r, ANIMALS.filter((a) => a.length >= 6)).toUpperCase();
  const start = ri(r, 0, 1), front = r() < 0.5;
  const idx = []; for (let i = start; i < word.length; i += 2) idx.push(i);
  let out = ""; for (const i of idx) out = front ? word[i] + out : out + word[i];
  let other = ""; for (let i = 1 - start; i < word.length; i += 2) other = front ? word[i] + other : other + word[i];
  const add = J(lang) ? (front ? `code = word.charAt(i) + code;` : `code = code + word.charAt(i);`) : (front ? `code = word[i] + code` : `code = code + word[i]`);
  const code = J(lang) ? [
    `String word = "${word}";`, `String code = "";`, ``,
    `for (int i = ${start}; i < word.length(); i += 2) {`, `    ${add}`, `}`,
    `System.out.println(code);`,
  ] : [
    `word = "${word}"`, `code = ""`, ``,
    `for i in range(${start}, len(word), 2):`, `    ${add}`, ``,
    `print(code)`,
  ];
  return {
    title: "Gate code", skill: "Loops & strings", kind: "Predict the output",
    story: "The animals locked the main gate with a secret code. The zoo's computer builds the code from an animal's name.",
    task: "What code does this print?", fmt: "Type the letters it prints",
    input: "text", code, answer: out, shown: out,
    check: (a) => flat(a).replace(/\s/g, "") === out,
    nudge: (a) => {
      const f = flat(a).replace(/\s/g, "");
      if (f === [...out].reverse().join("")) return "Right letters, wrong order. Look at which side of code each new letter is added on.";
      if (f === other || f === [...other].reverse().join("")) return `Check where i starts. It starts at ${start}, and index 0 is the first letter.`;
      if (f === word) return "The loop doesn't visit every letter. Look at how much i grows each time.";
      return "Make a little table: i, the letter at i, and code after that pass.";
    },
    hints: [
      "i grows by 2 each pass, so the loop visits every other index. Index 0 is the first letter.",
      `The loop visits i = ${idx.join(", ")}.`,
      `After the first pass, code is "${word[idx[0]]}". On each pass, the new letter goes on the ${front ? "front" : "end"}.`,
    ],
  };
}

/* ---------- Level 3: find and fix the bug (arrays/lists) ---------- */
const BUGS = {
  java: {
    start: { line: 4, fix: "Start i at 0 instead of 1" },
    end: { line: 4, fix: "Use i < pens.length instead of i <= pens.length" },
    index: { line: 5, fix: "Check pens[i] instead of pens[0]" },
    reset: { line: 6, fix: "Use stillOpen++ instead of stillOpen = 1" },
  },
  python: {
    start: { line: 4, fix: "Start the range at 0 instead of 1" },
    end: { line: 4, fix: "Use range(0, len(pens)) without the + 1" },
    index: { line: 5, fix: "Check pens[i] instead of pens[0]" },
    reset: { line: 6, fix: "Use still_open = still_open + 1 instead of still_open = 1" },
  },
};
const DECOYS = {
  java: ["Start stillOpen at 1 instead of 0", "Compare with \"closed\" instead of \"open\"", "Use i-- instead of i++", "Print pens.length instead of stillOpen"],
  python: ["Start still_open at 1 instead of 0", "Compare with \"closed\" instead of \"open\"", "Count down with range(len(pens), 0)", "Print len(pens) instead of still_open"],
};
function L3(r, lang) {
  const n = ri(r, 5, 6), pens = Array.from({ length: n }, () => (r() < 0.55 ? "open" : "closed"));
  const bug = pick(r, ["start", "end", "index", "reset"]);
  // Make sure the bug changes the result: first pen open, at least 2 open, at least 1 closed.
  pens[0] = "open"; pens[n - 1] = "closed";
  if (pens.filter((p) => p === "open").length < 2) pens[1] = "open";
  const list = pens.map((p) => `"${p}"`).join(", ");
  let code;
  if (J(lang)) {
    code = [
      `String[] pens = {${list}};`, `int stillOpen = 0;`, ``,
      bug === "start" ? `for (int i = 1; i < pens.length; i++) {` : bug === "end" ? `for (int i = 0; i <= pens.length; i++) {` : `for (int i = 0; i < pens.length; i++) {`,
      bug === "index" ? `    if (pens[0].equals("open")) {` : `    if (pens[i].equals("open")) {`,
      bug === "reset" ? `        stillOpen = 1;` : `        stillOpen++;`,
      `    }`, `}`,
      `System.out.println(stillOpen + " pens are open");`,
    ];
  } else {
    code = [
      `pens = [${list}]`, `still_open = 0`, ``,
      bug === "start" ? `for i in range(1, len(pens)):` : bug === "end" ? `for i in range(0, len(pens) + 1):` : `for i in range(0, len(pens)):`,
      bug === "index" ? `    if pens[0] == "open":` : `    if pens[i] == "open":`,
      bug === "reset" ? `        still_open = 1` : `        still_open = still_open + 1`,
      ``,
      `print(str(still_open) + " pens are open")`,
    ];
  }
  const b = BUGS[lang][bug];
  const options = shuffle(r, [b.fix, ...shuffle(r, DECOYS[lang]).slice(0, 3)]).map((t, i) => ({ id: "abcd"[i], text: t }));
  const right = options.find((o) => o.text === b.fix).id;
  const open = pens.filter((p) => p === "open").length;
  const H = {
    start: ["Think about which pens the loop actually checks.", "Look at the first value of i. What is the index of the very first pen?", `The first pen is "${pens[0]}". Does the loop ever look at it?`],
    end: ["Think about the very last pass through the loop.", `The last valid index is ${n - 1}. What is the biggest value i reaches?`, `There is no pens[${n}]. Which pass of the loop tries to use it?`],
    index: ["The loop visits every index. Look at which pen the if statement checks.", "Does the if look at a different pen on each pass?", "On the second pass, i is 1. Which pen does the if check then?"],
    reset: ["The loop and the if are fine. Watch what happens to the counter.", "Trace the counter: what should it be after two open pens? What is it?", `${open} pens are open, so that's what should print. Follow the counter to see what prints instead.`],
  }[bug];
  return {
    title: "Open pens", skill: J(lang) ? "Arrays" : "Lists", kind: "Find and fix the bug",
    story: "This code should count how many pens are still open, but it has exactly ONE bug.",
    task: "Which line has the bug, and what's the fix?", fmt: "Enter the line number, then pick the fix",
    input: "bug", code, options, answer: { line: b.line, opt: right }, shown: `line ${b.line}: ${b.fix}`,
    check: (a) => Number(a?.line) === b.line && a?.opt === right,
    nudge: (a) => Number(a?.line) === b.line ? "Right line! Now pick the fix that solves that line's problem." : a?.opt === right ? "Good fix, wrong line number. Which line would that fix change?" : "Not quite. Trace the loop for the first pen, then the last one.",
    hints: H,
  };
}

/* ---------- Level 4: fill in the blank (methods/functions) ---------- */
function L4(r, lang) {
  const m = pick(r, ["roar", "volume", "noise", "squeaks"]), b = pick(r, ["best", "top", "pick"]);
  const loud = r() < 0.5, fn = loud ? "loudest" : "quietest", op = loud ? ">" : "<", flip = loud ? "<" : ">";
  const code = J(lang) ? [
    `public static String ${fn}(String[] names, int[] ${m}) {`, `    int ${b} = 0;`,
    `    for (int i = 1; i < names.length; i++) {`, `        if ( ________ ) {`, `            ${b} = i;`, `        }`, `    }`,
    `    return names[${b}];`, `}`,
  ] : [
    `def ${fn}(names, ${m}):`, `    ${b} = 0`, `    for i in range(1, len(names)):`, `        if ________:`, `            ${b} = i`, `    return names[${b}]`,
  ];
  const A = `${m}[i]`, B = `${m}[${b}]`;
  const ok = new Set([`${A}${op}${B}`, `${B}${flip}${A}`, `${A}${op}=${B}`, `${B}${flip}=${A}`]);
  const t = (a) => tight(a).replace(/^\((.*)\)$/, "$1");
  return {
    title: "Roar meter", skill: J(lang) ? "Methods" : "Functions", kind: "Fill in the blank",
    story: `The keepers will lure the animals home with the ${fn} one. This ${J(lang) ? "method" : "function"} finds it, but one piece is missing.`,
    task: `What goes in the blank so ${fn} returns the ${loud ? "loudest" : "quietest"} animal's name?`, fmt: `Type just the condition (example: x[i] == y)`,
    input: "text", code, answer: `${A} ${op} ${B}`, shown: `${A} ${op} ${B}`,
    check: (a) => ok.has(t(a)),
    nudge: (a) => {
      const s = t(a);
      if (s === `${A}${flip}${B}` || s === `${B}${op}${A}`) return `That finds the opposite. Check the ${J(lang) ? "method" : "function"}'s name: ${fn}.`;
      if (s.includes("names")) return `Compare the numbers in ${m}, not the names.`;
      if (s.includes("[i-1]") || s.includes("[i+1]")) return `Compare with the best so far, ${B}, not a neighbour.`;
      return `Your condition should compare two values from ${m}.`;
    },
    hints: [
      `${b} holds the index of the ${loud ? "loudest" : "quietest"} animal found so far. When should it change?`,
      `Compare the current animal, ${A}, with the best so far, ${B}.`,
      `Your condition should be true when the current animal is ${loud ? "louder" : "quieter"} than the best one so far.`,
    ],
  };
}

/* ---------- Level 5: write a short function (strings + traversal) ---------- */
function L5(r, lang) {
  const species = shuffle(r, ["zebra", "otter", "llama", "panda", "gecko"]);
  const target = species[0][0].toUpperCase() + species[0].slice(1);
  const styles = [(s) => s, (s) => s.toUpperCase(), (s) => s[0].toUpperCase() + s.slice(1)];
  let list, exact, any;
  for (let g = 0; g < 50; g++) {
    list = Array.from({ length: 16 }, () => pick(r, styles)(pick(r, species.slice(0, 3))));
    exact = list.filter((s) => s === target).length; any = list.filter((s) => s.toLowerCase() === species[0]).length;
    if (any >= 4 && any - exact >= 2) break;
  }
  const rows = [0, 4, 8, 12].map((i) => list.slice(i, i + 4).map((s) => `"${s}"`).join(", "));
  const code = J(lang) ? [
    `String[] escaped = {`, ...rows.map((x, k) => `    ${x}${k < 3 ? "," : ""}`), `};`, ``,
    `public static int countEscaped(String[] escaped, String species) {`, `    // your code here`, `}`, ``,
    `System.out.println(countEscaped(escaped, "${target}"));`,
  ] : [
    `escaped = [`, ...rows.map((x, k) => `    ${x}${k < 3 ? "," : ""}`), `]`, ``,
    `def count_escaped(escaped, species):`, `    # your code here`, ``,
    `print(count_escaped(escaped, "${target}"))`,
  ];
  return {
    title: "Head count", skill: "Write a function", kind: "Write a short function",
    story: "The night camera logged every escaped animal, but the keeper typed in a hurry, so the capital letters are all over the place.",
    task: `Write ${J(lang) ? "countEscaped" : "count_escaped"} so it counts matches while ignoring upper/lower case, then run it. What does it print?`,
    fmt: "Enter the number it prints",
    input: "text", code, answer: any, shown: String(any), copy: true,
    check: (a) => { const n = String(a).match(/-?\d+/g); return !!n && n.length === 1 && Number(n[0]) === any; },
    nudge: (a) => { const n = Number((String(a).match(/-?\d+/) || [])[0]); return n === exact ? "Close! That counts only exact matches. Compare while ignoring upper/lower case." : "Print each name as your loop checks it, to see which ones match."; },
    hints: [
      "Start a counter at 0, loop over every name, and add 1 when the name matches.",
      J(lang) ? "escaped[i].equalsIgnoreCase(species) is true for \"ZEBRA\", \"zebra\" and \"Zebra\"." : "Compare lowercase copies, name.lower() == species.lower(), to ignore upper/lower case.",
      J(lang)
        ? "int count = 0;\nfor (int i = 0; i < escaped.length; i++) {\n    if ( ___ ) count++;\n}\nreturn count;"
        : "count = 0\nfor name in escaped:\n    if ___:\n        count = count + 1\nreturn count",
    ],
  };
}

/* ---------- Level 6: predict the output (objects / references) ---------- */
function L6(r, lang) {
  const [n1, n2] = shuffle(r, ["Koala", "Sloth", "Panda", "Lemur", "Otter", "Wombat"]).slice(0, 2);
  const x = ri(r, 1, 5), y = ri(r, 1, 5);
  let ops = []; for (let g = 0; g < 50; g++) { ops = Array.from({ length: 4 }, () => pick(r, ["a", "b", "b", "c"])); if (ops.includes("b") && ops.includes("a") && ops.includes("c")) break; }
  const ab = ops.filter((o) => o !== "c").length, cc = ops.filter((o) => o === "c").length;
  const out = `${n1}:${x + ab} ${n2}:${y + cc}`, wrongAlias = `${n1}:${x + ops.filter((o) => o === "a").length} ${n2}:${y + cc}`;
  const code = J(lang) ? [
    `public class Animal {`, `    private String name;`, `    private int naps;`, ``,
    `    public Animal(String n, int z) { name = n; naps = z; }`, `    public void nap() { naps++; }`,
    `    public String toString() { return name + ":" + naps; }`, `}`, ``,
    `Animal a = new Animal("${n1}", ${x});`, `Animal b = a;`, `Animal c = new Animal("${n2}", ${y});`, ``,
    ...ops.map((o) => `${o}.nap();`),
    `System.out.println(a + " " + c);`,
  ] : [
    `a = ["${n1}", ${x}]`, `b = a`, `c = ["${n2}", ${y}]`, ``,
    `def nap(animal):`, `    animal[1] = animal[1] + 1`, ``,
    ...ops.map((o) => `nap(${o})`), ``,
    `print(a[0] + ":" + str(a[1]), c[0] + ":" + str(c[1]))`,
  ];
  return {
    title: "Nap tracker", skill: J(lang) ? "Classes & objects" : "Lists & references", kind: "Predict the output",
    story: `Final gate! The ${n1} and the ${n2} only go home after their naps. The nap tracker shows who's ready.`,
    task: "What does this code print?", fmt: `Type the line it prints (example: Giraffe:3 Hippo:2)`,
    input: "text", code, answer: out, shown: out,
    check: (a) => flat(a).replace(/\s*:\s*/g, ":") === out.toUpperCase(),
    nudge: (a) => flat(a).replace(/\s*:\s*/g, ":") === wrongAlias.toUpperCase()
      ? `Careful: b = a does not make a new ${J(lang) ? "Animal" : "list"}. a and b are two names for the SAME one.`
      : "Keep a tally for each name as you go, line by line.",
    hints: [
      `The line b = a does not create a new ${J(lang) ? "Animal" : "list"}.`,
      `a and b are two names for ONE ${n1}. Every nap on a OR b adds to it.`,
      `${n1} starts with ${x} nap${x === 1 ? "" : "s"}. Count every line that naps a OR b. Then do the same for c, which starts with ${y}.`,
    ],
  };
}

export function makeLevels(code, lang) {
  const seed = (i) => rng(hash(norm(code) + "|zoo|" + i));
  return [L1, L2, L3, L4, L5, L6].map((f, i) => ({ ...f(seed(i + 1), lang), pts: PTS[i] }));
}
export function publicLevel(L) {
  const { answer, shown, check, nudge, hints, ...pub } = L;
  return { ...pub, code: pub.code.join("\n") };
}
export function avail(lv, i) {
  const base = PTS[i], used = HINT_COST.slice(0, lv.hints).reduce((a, c) => a + c, 0);
  return Math.max(Math.round(base * 0.25), Math.round(base * (1 - used)) - 5 * lv.wrong);
}
