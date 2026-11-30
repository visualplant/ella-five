// Quick check of list-update email composition. No network, no addresses.
import assert from "node:assert/strict";
const { composeListUpdateEmail, joinNatural, orderSlugs, MULTI_LIST_SUBJECT } = await import("../lib/list-update-email.ts");

const blurbs = {
  technical: [
    "Albert Alises Sorribas is a founding engineer on n8n Labs and the top contributor to Nod, an open-source agent with its own computer.",
    "Maosheng Guo built Diffbot Search Agent, a lighter harness for web research that Diffbot says beats the big general-purpose ones.",
    "Shailesh Vasandani, Rain's founding engineer, is steering engineering as Rain launched Agent Vaults, where agents hold and spend money.",
    "Miguel Rios-Berrios, ex-Twitter and ex-Brex, just open-sourced AgentRun, which gives agents durable execution and a control plane.",
    "Alex Patrascu is a Carta engineering manager credited as a builder of Evergreen, where teammates and agents ship together.",
  ],
  design: [
    "Pat Capulong designed the launch pages for Lightspark's Agent Accounts, money accounts that AI agents can hold and spend from.",
    "Sandeep Baskaran built BABU, an IBM plugin that lets an AI agent work directly on the Figma canvas with real Carbon components.",
    "Roman Kovalenko leads design at Wirex, which just launched Navoka, an agent with its own IBAN and card.",
    "Geoff Teehan, co-founder of Teehan+Lax and former Facebook design leader, now leads design at Lightspark.",
    "Zach Leach is the founding designer and head of design at Gamma, the AI product that has passed 100 million users.",
  ],
  product: [
    "Chethan Shriyan, an Alexa product veteran, leads AWS AgentCore payments, which just added checkout through Stripe, PayPal and Amazon Pay.",
    "Pooja Shah, Rain's head of product, launched Agent Vaults, where agents receive, hold, spend and send money under limits.",
    "Johan Cutych brings product and design together on n8n Labs and introduced Nod, the open-source agent, to the n8n community.",
    "Noah Zweben is a product manager on Claude Code's platform and Agent SDK, after leading product at Warp.",
    "Armond Zamanyan spent 12 years on payments product at Google and now runs product at Lightspark, which launched Agent Accounts.",
  ],
};

assert.equal(joinNatural(["Technical", "Design", "Product"]), "Technical, Design and Product");
assert.equal(joinNatural(["Technical", "Design"]), "Technical and Design");
assert.deepEqual(orderSlugs(["product", "technical", "design"]), ["technical", "design", "product"]);

const single = composeListUpdateEmail({
  categories: [{ slug: "technical", name: "Technical", items: blurbs.technical }],
  site: "https://ellafive.com",
});
assert.equal(single.subject, "New on Ella: the Technical five");
assert.equal(single.subjectNeedsApproval, false);
assert.match(single.textBody, /^Hi, it's Ella\. The Technical list just changed\. Here are the five I'm watching now:\n\nno\. 1: Albert/);
assert.match(single.textBody, /The full list, with sources: https:\/\/ellafive\.com\/technical\n\nElla$/);
assert.match(single.htmlBody, /font-family:Georgia,serif/);
assert.match(single.htmlBody, /it&#x27;s Ella/);
assert.match(single.htmlBody, /href="https:\/\/ellafive\.com\/technical"/);
assert.doesNotMatch(single.htmlBody, /TECHNICAL\n/);

const multi = composeListUpdateEmail({
  categories: [
    { slug: "technical", name: "Technical", items: blurbs.technical },
    { slug: "design", name: "Design", items: blurbs.design },
    { slug: "product", name: "Product", items: blurbs.product },
  ],
  site: "https://ellafive.com",
});
assert.equal(multi.subject, MULTI_LIST_SUBJECT);
assert.equal(multi.subjectNeedsApproval, false);
assert.equal(multi.names, "Technical, Design and Product");
assert.match(multi.textBody, /^Hi, it's Ella\. Some lists you subscribe to just changed\. Here are the five in Technical, Design and Product I'm watching now:\n\nTechnical\n\nno\. 1: Albert/);
assert.match(multi.textBody, /teammates and agents ship together\.\n\nDesign\n\nno\. 1: Pat Capulong/);
assert.match(multi.textBody, /The full lists, with sources: https:\/\/ellafive\.com\n\nElla$/);
assert.doesNotMatch(multi.htmlBody, /font-weight:\s*700/);
assert.match(multi.htmlBody, />Technical</);
assert.doesNotMatch(multi.htmlBody, />TECHNICAL</);
assert.match(multi.htmlBody, /href="https:\/\/ellafive\.com"/);
assert.doesNotMatch(multi.htmlBody, /\/technical"/);
assert.doesNotMatch(multi.textBody, /The Technical list just changed/);

console.log("list-update-email-check: ok");
console.log("--- single text ---");
console.log(single.textBody);
console.log("--- multi text ---");
console.log(multi.textBody);
