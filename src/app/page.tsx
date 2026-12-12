import { HomeNarrative } from "@/components/home/HomeNarrative";
import { getPageSocialMetadata } from "@/lib/seo";

const title = "Arbor — eight complete apps, one for each part of your life";
const description =
  "Eight standalone apps for planning, training, wellbeing, money and more. Each one is a complete app that works on its own. Join Arbor and they work together.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "https://arborapps.co/" },
  ...getPageSocialMetadata(title, description, "/"),
};

export default function Home() {
  return (
    <HomeNarrative />
  );
}
