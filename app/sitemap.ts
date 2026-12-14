import type { MetadataRoute } from "next";
import { verticals, vpath } from "@/lib/verticals";
import { abs } from "@/lib/data";
import { weeks } from "@/lib/weekly";
import { people } from "@/lib/people";
import { loadPosts } from "@/lib/blog";
import { personLastModified } from "@/lib/seo";
import { loadChangelog } from "@/lib/changelog";
import { publishedDirectorySitemapRows } from "@/lib/dir/people-db";
import { risingOnlySlugs } from "@/lib/rising-profile";
import { loadRising } from "@/lib/rising";
import { directorySitemapEntries } from "@/lib/dir/sitemap";

// Directory people come from the database, so refresh the sitemap every ten minutes instead of only at build.
export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const out: MetadataRoute.Sitemap = verticals.flatMap((v) => { const lm = new Date(v.updated);
    return [{ url: abs(vpath(v)), lastModified: lm, changeFrequency: "daily" as const, priority: 1 }, ...v.categories.map((c) => ({ url: abs(vpath(v, c.slug)), lastModified: lm, changeFrequency: "daily" as const, priority: 0.8 }))]; })
  ;
  out.push({ url: abs("/subscribe"), lastModified: new Date(verticals[0].updated), changeFrequency: "monthly", priority: 0.3 });
  out.push({ url: abs("/about"), lastModified: new Date(verticals[0].updated), changeFrequency: "monthly", priority: 0.4 });
  out.push({ url: abs("/contact"), lastModified: new Date(verticals[0].updated), changeFrequency: "yearly", priority: 0.3 });
  out.push({ url: abs("/privacy"), lastModified: new Date(verticals[0].updated), changeFrequency: "yearly", priority: 0.3 });
  out.push({ url: abs("/rising-stars"), lastModified: new Date(verticals[0].updated), changeFrequency: "weekly", priority: 0.5 });
  out.push({ url: abs("/developers"), lastModified: new Date(verticals[0].updated), changeFrequency: "monthly", priority: 0.3 });
  const cl = loadChangelog().releases[0];
  if (cl) out.push({ url: abs("/release-notes"), lastModified: new Date(cl.date + "T12:00:00-08:00"), changeFrequency: "daily", priority: 0.4 });
  const w = weeks(); if (w.length) { out.push({ url: abs("/archive"), lastModified: new Date(w[0] + "T12:00:00Z"), changeFrequency: "weekly", priority: 0.3 }); for (const d of w) out.push({ url: abs(`/archive/${d}`), lastModified: new Date(d + "T12:00:00Z"), changeFrequency: "yearly", priority: 0.2 }); }
  for (const e of people().values()) out.push({ url: abs(`/${e.home}/${e.slug}`), lastModified: personLastModified(e), changeFrequency: "monthly", priority: e.current ? 0.6 : 0.3 });
  // Rising Stars people without a top-five profile have their own page; a directory row for the same slug is not listed twice.
  const risingOnly = risingOnlySlugs();
  const risingAdded = new Map(loadRising().people.map((p) => [p.slug, p.added]));
  for (const slug of risingOnly) { const d = risingAdded.get(slug); out.push({ url: abs(`/people/${slug}`), lastModified: d ? new Date(d + "T12:00:00Z") : new Date(verticals[0].updated), changeFrequency: "monthly", priority: 0.3 }); }
  const listed = new Set([...people().keys(), ...risingOnly]);
  out.push(...directorySitemapEntries(await publishedDirectorySitemapRows(), listed, new Date(verticals[0].updated), abs));
  const posts = loadPosts();
  if (posts.length) {
    out.push({ url: abs("/blog"), lastModified: new Date(posts[0].date + "T12:00:00Z"), changeFrequency: "weekly", priority: 0.5 });
    for (const post of posts) out.push({ url: abs(`/blog/${post.slug}`), lastModified: new Date(post.date + "T12:00:00Z"), changeFrequency: "monthly", priority: 0.5 });
  }
  return out;
}
