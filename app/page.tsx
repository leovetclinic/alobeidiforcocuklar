import Storefront from "@/components/storefront";
import {getDb} from "@/db";
import {settings} from "@/db/schema";
import {eq} from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function Home() {
  let classicIntro = false;
  try {
    const [row] = await getDb().select({value: settings.value}).from(settings)
      .where(eq(settings.key, "storeIntroAppearance")).limit(1);
    classicIntro = row?.value === "classic";
  } catch {
    // The storefront can still load with the default when preferences are unavailable.
  }
  return <Storefront classicIntro={classicIntro}/>;
}
