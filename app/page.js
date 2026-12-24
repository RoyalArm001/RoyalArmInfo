import Profile from "./portfolio/OfficialProfile";
import { profileMetadata } from "./portfolio/seo";

export const metadata = profileMetadata("en");

export default function HomePage() {
  return <Profile lang="en" />;
}
