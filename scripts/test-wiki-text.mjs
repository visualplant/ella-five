import { firstSentences, isSentenceEnd, htmlToPlain, mentionsName } from "../lib/dir/wiki-text.ts";

let failed = 0;
function assert(name, cond) {
  if (!cond) {
    failed++;
    console.error("FAIL", name);
  } else {
    console.log("ok  ", name);
  }
}

const perplexityLead =
  "Perplexity AI, Inc., or simply Perplexity, is an American privately held software company offering a web search engine that processes user queries and synthesizes responses. Perplexity products use large language models and include web search capabilities which provide responses based on current Internet content, citing sources used. A free public version is available, while a paid Pro subscription offers access to more advanced language models and additional features.";

const companyQuote = firstSentences(perplexityLead, 320);
assert(
  "Inc., is not treated as a sentence end",
  companyQuote.startsWith("Perplexity AI, Inc., or simply Perplexity, is an American") && !companyQuote.startsWith(","),
);
assert("company lead includes the legal name and stays bounded", companyQuote.includes("Perplexity AI, Inc.") && companyQuote.length <= 400);
assert("no leading comma junk", !companyQuote.startsWith(",") && !companyQuote.startsWith(" or simply"));

const koum =
  "Jan Borysovych Koum is an American billionaire businessman and computer programmer. He is the co-founder and former CEO of WhatsApp, a mobile messaging app which was acquired by Facebook in 2014 for US$19.3 billion. According to Forbes, he has an estimated net worth of US$15.2 billion as of October 2023, making him one of the richest people in the world. Koum was ranked 44th on the Forbes' list of richest Americans in 2023 with a net worth of $15.1 billion.";
const koumQuote = firstSentences(koum, 320);
assert("does not split US$19.3 billion", koumQuote.includes("US$19.3 billion"));
assert("Koum starts at his name", koumQuote.startsWith("Jan Borysovych Koum is an American billionaire"));
assert("Koum includes the WhatsApp sentence", koumQuote.includes("co-founder and former CEO of WhatsApp"));
assert("Koum does not leak bare net-worth fragments", !koumQuote.includes(" 3 billion") && !koumQuote.includes(" 2 billion") && !koumQuote.includes(" 1 billion"));

const altman =
  "Samuel Harris Altman is an American entrepreneur and investor who has been the chief executive officer (CEO) of the artificial intelligence company OpenAI since 2019, except for a brief period in November 2023.";
assert("short extract is unchanged", firstSentences(altman, 320) === altman);

const aravindSection =
  "Aravind Srinivas is the CEO and co-founder of Perplexity AI. He previously held research positions at OpenAI, Google DeepMind, and other AI research institutions focusing on machine learning and artificial intelligence. In a March 2026 All-In episode, Srinivas said the incoming AI-related layoffs were a glorious future.";
const aravindQuote = firstSentences(aravindSection, 320);
assert("Aravind section starts with his name", aravindQuote.startsWith("Aravind Srinivas is the CEO and co-founder of Perplexity AI."));
assert("Aravind section includes the research sentence", aravindQuote.includes("OpenAI, Google DeepMind"));

const incEnd = "Acme, Inc. The next sentence starts here.";
// "Inc." followed by space and a capital CAN be an abbreviation; we treat Inc as abbrev so we won't split.
assert("Inc. before a capital is an abbreviation, not an end", !isSentenceEnd(incEnd, incEnd.indexOf(".")));

const html = `<div class="mw-content-ltr"><div class="mw-heading mw-heading2"><h2 id="Leadership">Leadership</h2></div>
<p>Aravind Srinivas is the CEO and co-founder of Perplexity AI.<sup class="reference"><a href="#cite_note-1"><span class="cite-bracket">[</span>1<span class="cite-bracket">]</span></a></sup> He previously held research positions at OpenAI.</p>
<div class="mw-references-wrap"><ol class="references"><li id="cite_note-1">A citation with junk.</li></ol></div></div>`;
const plain = htmlToPlain(html, "Leadership");
assert("htmlToPlain drops heading, cites, and reflist", plain === "Aravind Srinivas is the CEO and co-founder of Perplexity AI. He previously held research positions at OpenAI.");

const fold = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
assert("mentionsName finds the person", mentionsName(plain, ["Aravind Srinivas"], fold));
assert("mentionsName rejects a company-only lead", !mentionsName(companyQuote, ["Aravind Srinivas"], fold));

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");
