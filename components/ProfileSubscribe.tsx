import SubscribeForm from "@/components/SubscribeForm";
import { categories } from "@/lib/data";

/**
 * One light inline sign-up near the end of a profile page: the same opt-in form, consent line and
 * heading the blog posts already use. No pop-up, no modal. Sits below the profile content, above the back link.
 */
export default function ProfileSubscribe() {
  return (
    <div className="blog-sub pv-sub">
      <SubscribeForm
        categories={categories.map(({ slug, name }) => ({ slug, name }))}
        heading="Show me who’s building AI"
      />
    </div>
  );
}
