// assets/js/gate/config.js
// Փոխիր այստեղ PIN-ը, և հաղորդագրությունը՝ առանց հիմնական կոդը դիպչելու։
window.FT_GATE_CONFIG = {
  // Հեղինակային կարճ տեքստ (ցուցադրվում է PIN էջում)
  AUTHOR_BLURB:
    "Ես Սիփան Դանիելյանն եմ՝ «Տոհմածառ» կայքի հեղինակն ու մշակողը։ Կայքը նախատեսված է ձեր տոհմը անվտանգ կառուցելու համար, իսկ տվյալները պահվում են միայն ձեր սարքում։",

  // Հեղինակի հեռախոսահամար (կիրառվում է tel: հղման համար)
  AUTHOR_PHONE: "+37491733633",

  // PIN-ը ճիշտ լինելուց հետո ցուցադրվող կարճ տեքստ
  CONTACT_TEXT:
    "✅ PIN-ը հաստատվեց։ Հաջորդ քայլում լրացրեք տոհմի սկիզբը (հիմնադիր + որդիներ), հետո կանցնեք հիմնական էջ։",

  // 8 նիշանոց PIN-եր (10 օգտվողի համար) — կարող եք փոխել/ավելացնել հետագայում
  USER_PINS: [
    { pin: "48273915", label: "User-01", active: true },
    { pin: "59381724", label: "User-02", active: true },
    { pin: "71620493", label: "User-03", active: true },
    { pin: "84019567", label: "User-04", active: true },
    { pin: "27163840", label: "User-05", active: true },
    { pin: "90517263", label: "User-06", active: true },
    { pin: "13864052", label: "User-07", active: true },
    { pin: "62490518", label: "User-08", active: true },
    { pin: "35749061", label: "User-09", active: true },
    { pin: "80956327", label: "User-10", active: true },
  ],

  // (Optional) Google Sheet-ից PIN-երի աղբյուր
  // Եթե ուզում ես PIN-երը պահել Google Sheet-ում՝ այստեղ դիր Published link-ը (չի փոխվում)
  // Եթե դատարկ թողնես՝ կփորձի վերցնել localStorage-ից՝ ft_sheet_pins_url_v1
  SHEET_PINS_URL: "",

  // Մաստեր PIN (միայն քեզ համար) — եթե պետք է՝ կօգտագործենք admin գործիքներում
  // Կարող ես թողնել դատարկ, եթե հիմա պետք չէ
  MASTER_PIN: "",
};
