// High-confidence typo fixes shared by the browser (instant autocorrect while
// typing) and the server (query normalisation before searching).
export const FIXES: Record<string, string> = {
  որոման: "որոնման",
  որոնաման: "որոնման",
  որոնմամ: "որոնման",
  ինֆորմացիաա: "ինֆորմացիա",
  ինֆորմացա: "ինֆորմացիա",
  հայասատան: "Հայաստան",
  հայստան: "Հայաստան",
  հայաստն: "Հայաստան",
  երեվան: "Երևան",
  երևն: "Երևան",
  երեւան: "Երևան",
  գյումրը: "Գյումրի",
  տիեզեք: "տիեզերք",
  պատմույուն: "պատմություն",
  շաունակություն: "շարունակություն",
  շաորւնակույուն: "շարունակություն",
  եղանկ: "եղանակ",
  եղանակաին: "եղանակային",
  անբողջական: "ամբողջական",
  անբողջ: "ամբողջ",
  աշխաորւոմ: "աշխարհում",
  աշխարում: "աշխարհում",
  աշխար: "աշխարհ",
  հավաստույուն: "հավաստիություն",
  ֆունկիցա: "ֆունկցիա",
  ֆունկցա: "ֆունկցիա",
  armneia: "Armenia",
  armenai: "Armenia",
  yervan: "Yerevan",
  yerevn: "Yerevan",
  scince: "science",
  sience: "science",
  climte: "climate",
  wether: "weather",
  weahter: "weather",
  teh: "the",
  recieve: "receive",
  definately: "definitely",
  seperate: "separate",
  goverment: "government",
  enviroment: "environment",
  wikipeda: "wikipedia",
  javscript: "javascript",
  pyhton: "python",
  ереван: "Ереван",
  армения: "Армения",
  погада: "погода",
};

export function autocorrect(text: string) {
  return text.replace(/\p{L}+/gu, (w) => {
    const hit = FIXES[w.toLowerCase()];
    if (!hit) return w;
    // Preserve a leading capital typed by the user.
    return w[0] !== w[0].toLowerCase() ? hit[0].toUpperCase() + hit.slice(1) : hit;
  });
}
