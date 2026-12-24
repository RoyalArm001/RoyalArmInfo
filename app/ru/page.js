import Profile from "../portfolio/OfficialProfile";
import { profileMetadata } from "../portfolio/seo";

export const metadata = profileMetadata("ru");

export default function HomePage() {
  return <Profile lang="ru" />;
}
