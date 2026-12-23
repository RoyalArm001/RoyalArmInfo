import Translator from "./translator";

export const metadata = {
  title: { absolute: "RoyalArm Թարգմանիչ | Հայերեն · Անգլերեն · Ռուսերեն" },
  description:
    "Արագ առցանց և օֆլայն թարգմանիչ առանց API բանալիների՝ Google Translate ինտեգրացիայով և ձայնային ընթերցմամբ։",
  alternates: {
    canonical: "https://ai.royalarm.uk/translate",
  },
};

export default function TranslatePage() {
  return <Translator />;
}
