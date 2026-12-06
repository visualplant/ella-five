import { currentRoleFromSummary, personHeadline, cleanDescription, sentenceCase } from "../lib/dir/headline.ts";

let failed = 0;
function assert(name, cond) {
  if (!cond) {
    failed++;
    console.error("FAIL", name, cond);
  } else {
    console.log("ok  ", name);
  }
}

const aravind =
  "Aravind Srinivas is the CEO and co-founder of Perplexity AI. He previously held research positions at OpenAI, Google DeepMind, and other AI research institutions focusing on machine learning and artificial intelligence.";
assert(
  "Aravind role stops at the organization, not the next sentence",
  currentRoleFromSummary(aravind) === "CEO and co-founder of Perplexity AI",
);
assert(
  "Aravind headline is the role, not 'AI. He'",
  personHeadline(aravind, "AI Researcher") === "CEO and co-founder of Perplexity AI",
);

const altman =
  "Samuel Harris Altman is an American entrepreneur and investor who has been the chief executive officer (CEO) of the artificial intelligence company OpenAI since 2019, except for a brief removal from that role in 2023.";
assert("Sam Altman stays CEO of OpenAI", currentRoleFromSummary(altman) === "CEO of OpenAI");

const hassabis =
  "Sir Demis Hassabis is a British artificial intelligence (AI) researcher and entrepreneur. He is the chairman and co-founder of Google DeepMind and the chief scientist of Alphabet, as well as the chief executive officer and co-founder of Isomorphic Labs. Hassabis is also a UK Government AI Adviser.";
assert(
  "Demis Hassabis keeps chairman and co-founder of Google DeepMind",
  currentRoleFromSummary(hassabis) === "Chairman and co-founder of Google DeepMind",
);

const murati =
  'Ermira "Mira" Murati is an Albanian-American business executive. She is a co-founder and chief executive of Thinking Machines Lab, an artificial intelligence company she launched in February 2025.';
assert(
  "Mira Murati stays co-founder and CEO of Thinking Machines Lab",
  currentRoleFromSummary(murati) === "Co-founder and CEO of Thinking Machines Lab",
);

const musk = "Elon Reeve Musk is a businessman who is the chief executive officer of Tesla and SpaceX.";
assert("Tesla and SpaceX still parse", currentRoleFromSummary(musk) === "CEO of Tesla and SpaceX");

assert("cleanDescription drops born year", cleanDescription("American businessman (born 1971)") === "American businessman");
assert("no role falls back to description", personHeadline("A researcher in California.", "AI Researcher") === "AI Researcher");

assert("sentenceCase capitalizes a lowercase Wikidata description", sentenceCase("entrepreneur and computer scientist") === "Entrepreneur and computer scientist");
assert("sentenceCase leaves an already-capitalized title", sentenceCase("CEO of OpenAI") === "CEO of OpenAI");
assert("sentenceCase leaves AI Researcher", sentenceCase("AI Researcher") === "AI Researcher");
assert("lowercase description fallback is sentence-cased", personHeadline(null, "entrepreneur and computer scientist") === "Entrepreneur and computer scientist");
assert("born-year description is cleaned and left capitalized", personHeadline(null, "American entrepreneur and investor (born 1985)") === "American entrepreneur and investor");

if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");
