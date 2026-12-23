import Search from "./search";
export const metadata = {
  title: { absolute: "RoyalArm Search | Որոնում" },
  description: "Որոնեք ընտրված պաշտոնական և գիտական աղբյուրներում։",
  robots: { index: false, follow: false },
};
export const viewport = { themeColor: "#f7f8f4" };
export default function Page() {
  return <Search />;
}
