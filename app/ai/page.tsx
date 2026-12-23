import Search from "./search";

export const metadata = {
  title: { absolute: "RoyalArm Search | Համաշխարհային վստահելի որոնում" },
  description:
    "Որոնեք աշխարհի վստահելի պաշտոնական, գիտական, լրատվական և տեխնիկական աղբյուրներում՝ ավտոմատ ուղղմամբ և եղանակային դիզայնով։",
  alternates: {
    canonical: "https://ai.royalarm.uk/",
  },
};

export const viewport = { themeColor: "#14385c" };

export default function Page() {
  return (
    <>
      <link
        rel="search"
        type="application/opensearchdescription+xml"
        title="RoyalArm Search"
        href="/opensearch.xml"
      />
      <Search />
    </>
  );
}
