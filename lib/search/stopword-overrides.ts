// Site-specific changes to the standard SMART English stop list (lib/search/stopwords.ts), in the same
// style Elasticsearch and Solr handle custom stopwords. Keep this list short and edit it here.
// The effective stop-word set is (SMART ∪ ADDITIONS) − EXCEPTIONS, used for both field matching and
// prose ("mentioned") matching.

/** Words treated as stop words on this site even though the SMART list does not include them. */
export const ADDITIONS: readonly string[] = ["led", "people", "top", "lead"];

/** Words from the SMART list that stay searchable on this site ("per" is how people start typing "Perplexity"). */
export const EXCEPTIONS: readonly string[] = ["per"];
