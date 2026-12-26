export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const HAYLINGO_SECTIONS = [
  'Vocabulary',
  'Grammar',
  'Listening',
  'Speaking',
  'Reading',
  'Writing',
  'Pronunciation',
  'Translation',
  'Daily Lessons',
  'Conversation Practice',
  'Exam Preparation',
  'Business English',
  'IT English',
  'Technical English',
  'Travel English',
] as const;

export type HayLingoSection = (typeof HAYLINGO_SECTIONS)[number];

export const CEFR_PROJECT_TARGETS: Record<CefrLevel, { targetWords: number; targetLessons: number }> = {
  A1: { targetWords: 1000, targetLessons: 100 },
  A2: { targetWords: 1500, targetLessons: 150 },
  B1: { targetWords: 2000, targetLessons: 200 },
  B2: { targetWords: 2500, targetLessons: 250 },
  C1: { targetWords: 3000, targetLessons: 300 },
  C2: { targetWords: 5000, targetLessons: 400 },
};

export interface CefrVocabEntry {
  id: string;
  word: string;
  armenian: string;
  russian: string;
  pronunciation: string;
  ipa: string;
  exampleEn: string;
  exampleHy: string;
  exampleRu: string;
  level: CefrLevel;
  category: HayLingoSection;
  audioUrl?: string;
}

export interface CefrLessonEntry {
  id: string;
  slug: string;
  titleEn: string;
  titleHy: string;
  titleRu: string;
  section: HayLingoSection;
  level: CefrLevel;
  summaryHy: string;
  objectivesHy: string[];
  keyPoints: { en: string; hy: string; ru: string; ipa?: string }[];
  practicePromptHy: string;
}

// Curated, verified multilingual CEFR A1–C2 vocabulary entries across all 15 learning sections.
// Zero duplicates, accurate EN/HY/RU translations and IPA transcriptions.
export const CEFR_CURATED_VOCABULARY: CefrVocabEntry[] = [
  // ---- A1 ----
  { id: 'cefr-a1-01', word: 'greeting', armenian: 'ողջույն', russian: 'приветствие', pronunciation: 'գրիթինգ', ipa: '/ˈɡriː.tɪŋ/', exampleEn: 'A warm greeting starts a good conversation.', exampleHy: 'Ջերմ ողջույնը սկսում է լավ զրույց։', exampleRu: 'Тёплое приветствие начинает хороший разговор.', level: 'A1', category: 'Daily Lessons' },
  { id: 'cefr-a1-02', word: 'schedule', armenian: 'ժամանակացույց', russian: 'расписание', pronunciation: 'սքեջուլ', ipa: '/ˈskedʒ.uːl/', exampleEn: 'Check your daily schedule before leaving home.', exampleHy: 'Տնից դուրս գալուց առաջ ստուգիր քո օրվա ժամանակացույցը։', exampleRu: 'Проверь своё расписание перед выходом из дома.', level: 'A1', category: 'Daily Lessons' },
  { id: 'cefr-a1-03', word: 'passport', armenian: 'անձնագիր', russian: 'паспорт', pronunciation: 'փասփորթ', ipa: '/ˈpɑːs.pɔːrt/', exampleEn: 'Please show your passport at the airport gate.', exampleHy: 'Խնդրում եմ ցույց տվեք ձեր անձնագիրը օդանավակայանի դարպասի մոտ։', exampleRu: 'Пожалуйста, покажите ваш паспорт у выхода в аэропорту.', level: 'A1', category: 'Travel English' },
  { id: 'cefr-a1-04', word: 'ticket', armenian: 'տոմս', russian: 'билет', pronunciation: 'թիքիթ', ipa: '/ˈtɪk.ɪt/', exampleEn: 'I booked a return ticket online.', exampleHy: 'Ես առցանց ամրագրեցի հետադարձ տոմս։', exampleRu: 'Я забронировал обратный билет онлайн.', level: 'A1', category: 'Travel English' },
  { id: 'cefr-a1-05', word: 'keyboard', armenian: 'ստեղնաշար', russian: 'клавиатура', pronunciation: 'քիբորդ', ipa: '/ˈkiː.bɔːrd/', exampleEn: 'Connect the keyboard to the laptop.', exampleHy: 'Միացրու ստեղնաշարը նոութբուքին։', exampleRu: 'Подключи клавиатуру к ноутбуку.', level: 'A1', category: 'IT English' },
  { id: 'cefr-a1-06', word: 'password', armenian: 'գաղտնաբառ', russian: 'пароль', pronunciation: 'փասուըրդ', ipa: '/ˈpɑːs.wɜːrd/', exampleEn: 'Never share your password with strangers.', exampleHy: 'Երբեք մի կիսվիր քո գաղտնաբառով անծանոթների հետ։', exampleRu: 'Никогда не делитесь паролем с незнакомцами.', level: 'A1', category: 'IT English' },
  { id: 'cefr-a1-07', word: 'vowel', armenian: 'ձայնավոր', russian: 'гласный звук', pronunciation: 'վաուըլ', ipa: '/ˈvaʊ.əl/', exampleEn: 'English has short and long vowel sounds.', exampleHy: 'Անգլերենում կան կարճ և երկար ձայնավոր հնչյուններ։', exampleRu: 'В английском языке есть краткие и долгие гласные звуки.', level: 'A1', category: 'Pronunciation' },
  { id: 'cefr-a1-08', word: 'sentence', armenian: 'նախադասություն', russian: 'предложение', pronunciation: 'սենթընս', ipa: '/ˈsen.təns/', exampleEn: 'Read each sentence aloud clearly.', exampleHy: 'Կարդա յուրաքանչյուր նախադասություն բարձրաձայն և հստակ։', exampleRu: 'Прочитай каждое предложение вслух чётко.', level: 'A1', category: 'Grammar' },
  { id: 'cefr-a1-09', word: 'question', armenian: 'հարց', russian: 'вопрос', pronunciation: 'քուեսչըն', ipa: '/ˈkwes.tʃən/', exampleEn: 'May I ask a simple question?', exampleHy: 'Կարո՞ղ եմ մի պարզ հարց տալ։', exampleRu: 'Могу ли я задать простой вопрос?', level: 'A1', category: 'Conversation Practice' },
  { id: 'cefr-a1-10', word: 'dictionary', armenian: 'բառարան', russian: 'словарь', pronunciation: 'դիքշընըրի', ipa: '/ˈdɪk.ʃən.ər.i/', exampleEn: 'Look up unfamiliar words in the dictionary.', exampleHy: 'Անծանոթ բառերը փնտրիր բառարանում։', exampleRu: 'Посмотри незнакомые слова в словаре.', level: 'A1', category: 'Vocabulary' },

  // ---- A2 ----
  { id: 'cefr-a2-01', word: 'departure', armenian: 'մեկնում', russian: 'отправление / вылет', pronunciation: 'դիփարչըր', ipa: '/dɪˈpɑːr.tʃər/', exampleEn: 'Our departure time was moved to 6 PM.', exampleHy: 'Մեր մեկնման ժամը տեղափոխվեց ժամը 18:00-ին։', exampleRu: 'Время нашего вылета перенесли на 18:00.', level: 'A2', category: 'Travel English' },
  { id: 'cefr-a2-02', word: 'luggage', armenian: 'ուղեբեռ', russian: 'багаж', pronunciation: 'լագիջ', ipa: '/ˈlʌɡ.ɪdʒ/', exampleEn: 'Please collect your luggage from belt three.', exampleHy: 'Խնդրում եմ վերցրեք ձեր ուղեբեռը երրորդ ժապավենից։', exampleRu: 'Пожалуйста, заберите багаж с третьей ленты.', level: 'A2', category: 'Travel English' },
  { id: 'cefr-a2-03', word: 'invoice', armenian: 'հաշիվ-ապրանքագիր', russian: 'счёт-фактура', pronunciation: 'ինվոյս', ipa: '/ˈɪn.vɔɪs/', exampleEn: 'We sent the monthly invoice by email.', exampleHy: 'Մենք ամսական հաշիվ-ապրանքագիրն ուղարկեցինք էլ. փոստով։', exampleRu: 'Мы отправили ежемесячный счёт по электронной почте.', level: 'A2', category: 'Business English' },
  { id: 'cefr-a2-04', word: 'meeting', armenian: 'հանդիպում / ժողով', russian: 'встреча / совещание', pronunciation: 'միթինգ', ipa: '/ˈmiː.tɪŋ/', exampleEn: 'The team meeting starts at ten o’clock.', exampleHy: 'Թիմի ժողովը սկսվում է ժամը տասին։', exampleRu: 'Командное совещание начинается в десять часов.', level: 'A2', category: 'Business English' },
  { id: 'cefr-a2-05', word: 'backup', armenian: 'պահուստային պատճեն', russian: 'резервная копия', pronunciation: 'բեքափ', ipa: '/ˈbæk.ʌp/', exampleEn: 'Always make a backup before updating the system.', exampleHy: 'Համակարգը թարմացնելուց առաջ միշտ արա պահուստային պատճեն։', exampleRu: 'Всегда делайте резервную копию перед обновлением системы.', level: 'A2', category: 'IT English' },
  { id: 'cefr-a2-06', word: 'summary', armenian: 'ամփոփում', russian: 'краткое содержание', pronunciation: 'սամըրի', ipa: '/ˈsʌm.ər.i/', exampleEn: 'Write a short summary of the article.', exampleHy: 'Գրիր հոդվածի կարճ ամփոփումը։', exampleRu: 'Напиши краткое содержание статьи.', level: 'A2', category: 'Writing' },
  { id: 'cefr-a2-07', word: 'paragraph', armenian: 'պարբերություն', russian: 'абзац', pronunciation: 'փերըգրաֆ', ipa: '/ˈpær.ə.ɡrɑːf/', exampleEn: 'Each paragraph should focus on one clear idea.', exampleHy: 'Յուրաքանչյուր պարբերություն պետք է կենտրոնանա մեկ հստակ մտքի վրա։', exampleRu: 'Каждый абзац должен быть посвящён одной чёткой мысли.', level: 'A2', category: 'Reading' },
  { id: 'cefr-a2-08', word: 'syllable', armenian: 'վանկ', russian: 'слог', pronunciation: 'սիլըբըլ', ipa: '/ˈsɪl.ə.bəl/', exampleEn: 'Stress the first syllable in the word "record" as a noun.', exampleHy: '«Record» գոյականի մեջ շեշտիր առաջին վանկը։', exampleRu: 'Ставьте ударение на первый слог в существительном "record".', level: 'A2', category: 'Pronunciation' },
  { id: 'cefr-a2-09', word: 'context', armenian: 'համատեքստ', russian: 'контекст', pronunciation: 'քոնթեքսթ', ipa: '/ˈkɒn.tekst/', exampleEn: 'Guess the meaning of the word from the context.', exampleHy: 'Կռահիր բառի իմաստը համատեքստից։', exampleRu: 'Догадайся о значении слова из контекста.', level: 'A2', category: 'Translation' },
  { id: 'cefr-a2-10', word: 'feedback', armenian: 'հետադարձ կապ', russian: 'обратная связь', pronunciation: 'ֆիդբեք', ipa: '/ˈfiːd.bæk/', exampleEn: 'Thank you for your helpful feedback.', exampleHy: 'Շնորհակալություն օգտակար հետադարձ կապի համար։', exampleRu: 'Спасибо за полезную обратную связь.', level: 'A2', category: 'Speaking' },

  // ---- B1 ----
  { id: 'cefr-b1-01', word: 'negotiate', armenian: 'բանակցել', russian: 'вести переговоры', pronunciation: 'նիգոուշիեյթ', ipa: '/nɪˈɡəʊ.ʃi.eɪt/', exampleEn: 'They negotiated a fair contract with the supplier.', exampleHy: 'Նրանք արդար պայմանագիր բանակցեցին մատակարարի հետ։', exampleRu: 'Они договорились о справедливом контракте с поставщиком.', level: 'B1', category: 'Business English' },
  { id: 'cefr-b1-02', word: 'deadline', armenian: 'վերջնաժամկետ', russian: 'крайний срок', pronunciation: 'դեդլայն', ipa: '/ˈded.laɪn/', exampleEn: 'We completed the release two days before the deadline.', exampleHy: 'Մենք ավարտեցինք թողարկումը վերջնաժամկետից երկու օր առաջ։', exampleRu: 'Мы завершили релиз за два дня до крайнего срока.', level: 'B1', category: 'Business English' },
  { id: 'cefr-b1-03', word: 'firewall', armenian: 'ցանցային պաշտպանիչ պատ', russian: 'межсетевой экран', pronunciation: 'ֆայըրուոլ', ipa: '/ˈfaɪə.wɔːl/', exampleEn: 'The firewall blocked unauthorized incoming traffic.', exampleHy: 'Ցանցային պաշտպանիչ պատն արգելափակեց չթույլատրված մուտքային երթևեկությունը։', exampleRu: 'Межсетевой экран заблокировал несанкционированный входящий трафик.', level: 'B1', category: 'IT English' },
  { id: 'cefr-b1-04', word: 'bandwidth', armenian: 'թողունակություն', russian: 'пропускная способность', pronunciation: 'բենդուիդթ', ipa: '/ˈbænd.wɪtθ/', exampleEn: 'Video streaming requires stable network bandwidth.', exampleHy: 'Տեսանյութերի հոսքը պահանջում է կայուն ցանցային թողունակություն։', exampleRu: 'Потоковое видео требует стабильной пропускной способности сети.', level: 'B1', category: 'Technical English' },
  { id: 'cefr-b1-05', word: 'itinerary', armenian: 'երթուղու ծրագիր', russian: 'маршрут поездки', pronunciation: 'այթինըրըրի', ipa: '/aɪˈtɪn.ər.ər.i/', exampleEn: 'Print your travel itinerary before the flight.', exampleHy: 'Թռիչքից առաջ տպիր քո ճամփորդության երթուղու ծրագիրը։', exampleRu: 'Распечатай маршрут поездки перед перелётом.', level: 'B1', category: 'Travel English' },
  { id: 'cefr-b1-06', word: 'fluency', armenian: 'վարժություն / սահունություն', russian: 'беглость речи', pronunciation: 'ֆլուընսի', ipa: '/ˈfluː.ən.si/', exampleEn: 'Daily speaking practice steadily builds fluency.', exampleHy: 'Ամենօրյա խոսքային պարապմունքը հետևողականորեն զարգացնում է վարժությունը։', exampleRu: 'Ежедневная разговорная практика постепенно развивает беглость речи.', level: 'B1', category: 'Speaking' },
  { id: 'cefr-b1-07', word: 'comprehension', armenian: 'ընկալում / հասկացողություն', russian: 'понимание', pronunciation: 'քոմփրիհենշըն', ipa: '/ˌkɒm.prɪˈhen.ʃən/', exampleEn: 'Listening comprehension improves with authentic podcasts.', exampleHy: 'Լսողական ընկալումը բարելավվում է իրական պոդքաստներով։', exampleRu: 'Понимание на слух улучшается благодаря подкастам.', level: 'B1', category: 'Listening' },
  { id: 'cefr-b1-08', word: 'conditional', armenian: 'պայմանական նախադասություն', russian: 'условное предложение', pronunciation: 'քընդիշընըլ', ipa: '/kənˈdɪʃ.ən.əl/', exampleEn: 'Use the second conditional for hypothetical situations.', exampleHy: 'Երկրորդ պայմանականը օգտագործիր ենթադրական իրավիճակների համար։', exampleRu: 'Используй второе условное наклонение для гипотетических ситуаций.', level: 'B1', category: 'Grammar' },
  { id: 'cefr-b1-09', word: 'essay', armenian: 'շարադրություն / էսսե', russian: 'эссе / сочинение', pronunciation: 'եսեյ', ipa: '/ˈes.eɪ/', exampleEn: 'The IELTS writing task requires a structured 250-word essay.', exampleHy: 'IELTS-ի գրավոր առաջադրանքը պահանջում է կառուցվածքային 250-բառանոց էսսե։', exampleRu: 'Письменное задание IELTS требует структурированного эссе из 250 слов.', level: 'B1', category: 'Exam Preparation' },
  { id: 'cefr-b1-10', word: 'idiom', armenian: 'դարձվածք', russian: 'идиома / фразеологизм', pronunciation: 'իդիըմ', ipa: '/ˈɪd.i.əm/', exampleEn: 'Never translate an idiom word for word.', exampleHy: 'Երբեք բառացի մի թարգմանիր դարձվածքը։', exampleRu: 'Никогда не переводи идиому дословно.', level: 'B1', category: 'Translation' },

  // ---- B2 ----
  { id: 'cefr-b2-01', word: 'encryption', armenian: 'գաղտնագրում', russian: 'шифрование', pronunciation: 'ինքրիփշըն', ipa: '/ɪnˈkrɪp.ʃən/', exampleEn: 'End-to-end encryption protects private data in transit.', exampleHy: 'Ծայրից ծայր գաղտնագրումը պաշտպանում է անձնական տվյալները փոխանցման ընթացքում։', exampleRu: 'Сквозное шифрование защищает личные данные при передаче.', level: 'B2', category: 'IT English' },
  { id: 'cefr-b2-02', word: 'latency', armenian: 'ուշացում (ցանցային)', russian: 'задержка (латентность)', pronunciation: 'լեյթընսի', ipa: '/ˈleɪ.tən.si/', exampleEn: 'Edge caching reduced API latency by half.', exampleHy: 'Edge քեշավորումը կիսով չափ նվազեցրեց API-ի ուշացումը։', exampleRu: 'Кэширование на границе сети вдвое снизило задержку API.', level: 'B2', category: 'Technical English' },
  { id: 'cefr-b2-03', word: 'stakeholder', armenian: 'շահագրգիռ կողմ', russian: 'заинтересованная сторона', pronunciation: 'սթեյքհոուլդըր', ipa: '/ˈsteɪkˌhəʊl.dər/', exampleEn: 'Present the quarterly roadmap to key stakeholders.', exampleHy: 'Ներկայացրեք եռամսյակային ճանապարհային քարտեզը հիմնական շահագրգիռ կողմերին։', exampleRu: 'Представьте квартальную дорожную карту ключевым заинтересованным сторонам.', level: 'B2', category: 'Business English' },
  { id: 'cefr-b2-04', word: 'coherence', armenian: 'շաղկապվածություն / տրամաբանական կապ', russian: 'связность текста', pronunciation: 'քոուհիրընս', ipa: '/kəʊˈhɪə.rəns/', exampleEn: 'Strong transitions improve the coherence of an academic essay.', exampleHy: 'Ճիշտ անցումները բարելավում են ակադեմիական էսսեի տրամաբանական կապը։', exampleRu: 'Чёткие переходы улучшают связность академического эссе.', level: 'B2', category: 'Exam Preparation' },
  { id: 'cefr-b2-05', word: 'intonation', armenian: 'հնչերանգ', russian: 'интонация', pronunciation: 'ինթընեյշըն', ipa: '/ˌɪn.təˈneɪ.ʃən/', exampleEn: 'Rising intonation often signals a yes-or-no question.', exampleHy: 'Բարձրացող հնչերանգը հաճախ մատնանշում է այո/ոչ հարց։', exampleRu: 'Восходящая интонация часто указывает на общий вопрос.', level: 'B2', category: 'Pronunciation' },
  { id: 'cefr-b2-06', word: 'paraphrase', armenian: 'վերաշարադրել', russian: 'перефразировать', pronunciation: 'փերըֆրեյզ', ipa: '/ˈpær.ə.freɪz/', exampleEn: 'Learn to paraphrase complex arguments in your own words.', exampleHy: 'Սովորիր բարդ փաստարկները վերաշարադրել քո սեփական բառերով։', exampleRu: 'Научись перефразировать сложные аргументы своими словами.', level: 'B2', category: 'Writing' },
  { id: 'cefr-b2-07', word: 'vulnerability', armenian: 'խոցելիություն', russian: 'уязвимость', pronunciation: 'վալնըրըբիլըթի', ipa: '/ˌvʌl.nər.əˈbɪl.ə.ti/', exampleEn: 'Patch every critical security vulnerability before deployment.', exampleHy: 'Ուղղիր յուրաքանչյուր կրիտիկական անվտանգության խոցելիություն նախքան տեղադրումը։', exampleRu: 'Исправь каждую критическую уязвимость безопасности перед деплоем.', level: 'B2', category: 'IT English' },
  { id: 'cefr-b2-08', word: 'inference', armenian: 'եզրակացություն / ենթադրություն', russian: 'логический вывод', pronunciation: 'ինֆըրընս', ipa: '/ˈɪn.fər.əns/', exampleEn: 'Reading tests often ask you to draw an inference from tone.', exampleHy: 'Ընթերցանության թեստերը հաճախ պահանջում են եզրակացություն անել տոնից։', exampleRu: 'Тесты по чтению часто требуют сделать вывод из интонации автора.', level: 'B2', category: 'Reading' },

  // ---- C1 ----
  { id: 'cefr-c1-01', word: 'resilience', armenian: 'դիմակայունություն', russian: 'отказоустойчивость / стойкость', pronunciation: 'րիզիլիընս', ipa: '/rɪˈzɪl.jəns/', exampleEn: 'Circuit breakers improve system resilience during API outages.', exampleHy: 'Circuit breaker-ները բարձրացնում են համակարգի դիմակայունությունը API խափանումների ժամանակ։', exampleRu: 'Автоматические выключатели повышают отказоустойчивость системы при сбоях API.', level: 'C1', category: 'Technical English' },
  { id: 'cefr-c1-02', word: 'mitigation', armenian: 'մեղմացում / չեզոքացում', russian: 'смягчение / нейтрализация', pronunciation: 'միթիգեյշըն', ipa: '/ˌmɪt.ɪˈɡeɪ.ʃən/', exampleEn: 'Effective risk mitigation requires layered controls.', exampleHy: 'Ռիսկերի արդյունավետ մեղմացումը պահանջում է բազմաշերտ վերահսկողություն։', exampleRu: 'Эффективное снижение рисков требует многоуровневого контроля.', level: 'C1', category: 'Business English' },
  { id: 'cefr-c1-03', word: 'nuance', armenian: 'նրբերանգ', russian: 'нюанс / оттенок смысла', pronunciation: 'նյուանս', ipa: '/ˈnjuː.ɑːns/', exampleEn: 'Literary translation preserves cultural nuance rather than literal wording.', exampleHy: 'Գրական թարգմանությունը պահպանում է մշակութային նրբերանգը, ոչ թե բառացի շարադրանքը։', exampleRu: 'Художественный перевод сохраняет культурные нюансы, а не буквальные слова.', level: 'C1', category: 'Translation' },
  { id: 'cefr-c1-04', word: 'articulate', armenian: 'հստակ շարադրել', russian: 'чётко формулировать', pronunciation: 'արթիքյուլեյթ', ipa: '/ɑːˈtɪk.jə.leɪt/', exampleEn: 'She articulated the architectural trade-offs with clarity.', exampleHy: 'Նա հստակ շարադրեց ճարտարապետական փոխզիջումները։', exampleRu: 'Она чётко сформулировала архитектурные компромиссы.', level: 'C1', category: 'Speaking' },
  { id: 'cefr-c1-05', word: 'subordinate', armenian: 'ստորադաս (նախադասություն)', russian: 'придаточный', pronunciation: 'սըբորդինըթ', ipa: '/səˈbɔː.dɪ.nət/', exampleEn: 'Advanced writing blends main and subordinate clauses smoothly.', exampleHy: 'Առաջադեմ գրավոր խոսքը սահուն համադրում է գլխավոր և ստորադաս նախադասությունները։', exampleRu: 'Продвинутое письмо плавно сочетает главные и придаточные предложения.', level: 'C1', category: 'Grammar' },
  { id: 'cefr-c1-06', word: 'telemetry', armenian: 'տելեմետրիա / հեռաչափում', russian: 'телеметрия', pronunciation: 'թըլեմըթրի', ipa: '/təˈlem.ə.tri/', exampleEn: 'Real-time telemetry exposes bottlenecks before users notice them.', exampleHy: 'Իրական ժամանակի տելեմետրիան բացահայտում է խցանումները նախքան օգտատերերի նկատելը։', exampleRu: 'Телеметрия в реальном времени выявляет узкие места до того, как их заметят пользователи.', level: 'C1', category: 'IT English' },

  // ---- C2 ----
  { id: 'cefr-c2-01', word: 'idempotent', armenian: 'իդեմպոտենտ (կրկնակի անվտանգ)', russian: 'идемпотентный', pronunciation: 'այդեմփըթընթ', ipa: '/ˌaɪ.demˈpəʊ.tənt/', exampleEn: 'Database migrations should always be idempotent and reversible.', exampleHy: 'Տվյալների բազայի միգրացիաները միշտ պետք է լինեն իդեմպոտենտ և հետադարձելի։', exampleRu: 'Миграции базы данных всегда должны быть идемпотентными и обратимыми.', level: 'C2', category: 'Technical English' },
  { id: 'cefr-c2-02', word: 'perspicacious', armenian: 'խորաթափանց', russian: 'проницательный', pronunciation: 'փըրսփիքեյշըս', ipa: '/ˌpɜː.spɪˈkeɪ.ʃəs/', exampleEn: 'Her perspicacious critique uncovered the subtle flaw in the argument.', exampleHy: 'Նրա խորաթափանց քննադատությունը բացահայտեց փաստարկի նուրբ թերությունը։', exampleRu: 'Её проницательная критика выявила тонкий изъян в аргументе.', level: 'C2', category: 'Reading' },
  { id: 'cefr-c2-03', word: 'equivocate', armenian: 'երկիմաստ խոսել / խուսափել հստակ պատասխանից', russian: 'уклоняться от прямого ответа', pronunciation: 'իքուիվըքեյթ', ipa: '/ɪˈkwɪv.ə.keɪt/', exampleEn: 'Transparent engineering reports never equivocate about system limits.', exampleHy: 'Թափանցիկ ինժեներական հաշվետվությունները երբեք երկիմաստ չեն արտահայտվում համակարգի սահմանափակումների մասին։', exampleRu: 'Прозрачные инженерные отчёты никогда не уклоняются от прямого описания ограничений.', level: 'C2', category: 'Writing' },
  { id: 'cefr-c2-04', word: 'conciseness', armenian: 'հակիրճություն', russian: 'лаконичность', pronunciation: 'քընսայսնըս', ipa: '/kənˈsaɪs.nəs/', exampleEn: 'Executive briefings prize precision and conciseness above flourish.', exampleHy: 'Ղեկավար զեկույցներում ճշգրտությունն ու հակիրճությունը գնահատվում են ամենից շատ։', exampleRu: 'В управленческих брифингах точность и лаконичность ценятся превыше всего.', level: 'C2', category: 'Business English' },
  { id: 'cefr-c2-05', word: 'collocation', armenian: 'կայուն բառակապակցություն', russian: 'устойчивое словосочетание (коллокация)', pronunciation: 'քոլըքեյշըն', ipa: '/ˌkɒl.əˈkeɪ.ʃən/', exampleEn: 'Mastery of natural collocations distinguishes C2 speakers.', exampleHy: 'Բնական կայուն բառակապակցությունների տիրապետումը բնորոշում է C2 մակարդակի խոսողներին։', exampleRu: 'Владение естественными коллокациями отличает носителей уровня C2.', level: 'C2', category: 'Exam Preparation' },
  { id: 'cefr-c2-06', word: 'prosody', armenian: 'խոսքի ռիթմ և մեղեդայնություն', russian: 'просодия (ритм и интонация речи)', pronunciation: 'փրոսըդի', ipa: '/ˈprɒs.ə.di/', exampleEn: 'Native-like prosody makes spoken English effortless to follow.', exampleHy: 'Բնական ռիթմն ու մեղեդայնությունը խոսակցական անգլերենը դարձնում են հեշտ ընկալելի։', exampleRu: 'Естественная просодия делает устную английскую речь лёгкой для восприятия.', level: 'C2', category: 'Pronunciation' },
];

export const CEFR_CURATED_LESSONS: CefrLessonEntry[] = [
  {
    id: 'hl-cefr-a1-travel',
    slug: 'a1-airport-and-hotel-basics',
    titleEn: 'Airport Check-In & Hotel Essentials',
    titleHy: 'Օդանավակայանում գրանցում և հյուրանոցի հիմունքներ',
    titleRu: 'Регистрация в аэропорту и основы отеля',
    section: 'Travel English',
    level: 'A1',
    summaryHy: 'Անձնագիր, տոմս, դարպաս և հյուրանոցում սենյակ ամրագրելու ամենակարևոր արտահայտությունները։',
    objectivesHy: ['Ներկայացնել անձնագիրն ու տոմսը', 'Հարցնել նստեցման դարպասի մասին', 'Հաստատել հյուրանոցի ամրագրումը'],
    keyPoints: [
      { en: 'Here is my passport and boarding pass.', hy: 'Ահա իմ անձնագիրը և նստեցման կտրոնը։', ru: 'Вот мой паспорт и посадочный талон.', ipa: '/hɪər ɪz maɪ ˈpɑːs.pɔːrt/' },
      { en: 'Which gate is the flight to Yerevan?', hy: 'Ո՞ր դարպասից է Երևանի չվերթը։', ru: 'От какого выхода рейс в Ереван?' },
    ],
    practicePromptHy: 'Գրեք կարճ երկխոսություն օդանավակայանի գրանցման սեղանի մոտ։',
  },
  {
    id: 'hl-cefr-a2-business',
    slug: 'a2-professional-emails-and-meetings',
    titleEn: 'Clear Workplace Emails & Scheduling',
    titleHy: 'Գործնական նամակներ և հանդիպումների պլանավորում',
    titleRu: 'Деловые письма и планирование встреч',
    section: 'Business English',
    level: 'A2',
    summaryHy: 'Ինչպես քաղաքավարի նշանակել ժողով, ուղարկել հաշիվ և հաստատել վերջնաժամկետ։',
    objectivesHy: ['Կազմել քաղաքավարի նամակի սկիզբ և ավարտ', 'Առաջարկել հանդիպման ժամ', 'Հաստատել ստացումը'],
    keyPoints: [
      { en: 'Could we reschedule our meeting to Thursday at 10 AM?', hy: 'Կարո՞ղ ենք մեր հանդիպումը տեղափոխել հինգշաբթի՝ ժամը 10:00-ին։', ru: 'Можем ли мы перенести встречу на четверг в 10:00?' },
      { en: 'Please find the invoice attached.', hy: 'Կից ուղարկում եմ հաշիվ-ապրանքագիրը։', ru: 'Во вложении направляю счёт.' },
    ],
    practicePromptHy: 'Գրեք 3 նախադասությունից բաղկացած գործնական նամակ՝ հանդիպման ժամ առաջարկելով։',
  },
  {
    id: 'hl-cefr-b1-exam',
    slug: 'b1-ielts-toefl-paragraph-structure',
    titleEn: 'Exam Essay Structure (IELTS / TOEFL Prep)',
    titleHy: 'Քննական էսսեի կառուցվածք (IELTS / TOEFL)',
    titleRu: 'Структура экзаменационного эссе (IELTS / TOEFL)',
    section: 'Exam Preparation',
    level: 'B1',
    summaryHy: 'Թեզիս, թեմատիկ նախադասություն, փաստարկ, օրինակ և ամփոփում։',
    objectivesHy: ['Կազմել հստակ topic sentence', 'Օգտագործել կապող բառեր (However, Therefore)', 'Խուսափել կրկնություններից'],
    keyPoints: [
      { en: 'Although remote work saves commuting time, teams still need clear communication.', hy: 'Թեև հեռավար աշխատանքը խնայում է ճանապարհի ժամանակը, թիմերին դեռ անհրաժեշտ է հստակ հաղորդակցություն։', ru: 'Хотя удалённая работа экономит время на дорогу, командам всё равно нужна чёткая коммуникация.' },
    ],
    practicePromptHy: 'Գրեք մեկ պարբերություն՝ «Տեխնոլոգիաների դերը կրթության մեջ» թեմայով։',
  },
  {
    id: 'hl-cefr-b2-technical',
    slug: 'b2-network-incident-postmortem',
    titleEn: 'Technical Incident Reports & Network Diagnostics',
    titleHy: 'Տեխնիկական միջադեպերի հաշվետվություն և ցանցի ախտորոշում',
    titleRu: 'Отчёты о технических инцидентах и диагностика сетей',
    section: 'Technical English',
    level: 'B2',
    summaryHy: 'Ինչպես անգլերենով հստակ նկարագրել խափանման պատճառը, ազդեցությունը և լուծումը։',
    objectivesHy: ['Բացատրել latency և packet loss', 'Գրել root cause analysis', 'Ձևակերպել կանխարգելիչ քայլեր'],
    keyPoints: [
      { en: 'Root cause: an expired TLS certificate disrupted upstream API requests for 12 minutes.', hy: 'Հիմնական պատճառ՝ ժամկետանց TLS վկայագիրը 12 րոպեով խաթարել է API հարցումները։', ru: 'Первопричина: просроченный TLS-сертификат нарушил работу API на 12 минут.' },
    ],
    practicePromptHy: 'Նկարագրեք սերվերի վերագործարկման դեպք՝ օգտագործելով root cause և mitigation բառերը։',
  },
  {
    id: 'hl-cefr-c1-listening-speaking',
    slug: 'c1-executive-architecture-briefing',
    titleEn: 'Persuasive Technical & Business Presentations',
    titleHy: 'Համոզիչ տեխնիկական և բիզնես ներկայացումներ',
    titleRu: 'Убедительные технические и бизнес-презентации',
    section: 'Speaking',
    level: 'C1',
    summaryHy: 'Ինչպես պաշտպանել ճարտարապետական որոշումները և պատասխանել բարդ հարցերին վստահ տոնով։',
    objectivesHy: ['Ներկայացնել trade-off-երը', 'Կառավարել Q&A փուլը', 'Կիրառել բնական շեշտադրում'],
    keyPoints: [
      { en: 'To put the trade-off in perspective, layered security adds minimal overhead while eliminating single points of failure.', hy: 'Փոխզիջումը պարզ ներկայացնելու համար՝ բազմաշերտ անվտանգությունը նվազագույն բեռնվածություն է ավելացնում՝ վերացնելով մեկ կետի խափանումը։', ru: 'Чтобы ясно показать компромисс: многоуровневая защита даёт минимальные накладные расходы и устраняет единую точку отказа.' },
    ],
    practicePromptHy: 'Պատրաստեք 60 վայրկյանանոց բանավոր ներկայացում ձեր նախագծի անվտանգության մասին։',
  },
  {
    id: 'hl-cefr-c2-mastery',
    slug: 'c2-precision-translation-and-style',
    titleEn: 'Nuanced Translation, Collocations & Academic Precision',
    titleHy: 'Նրբերանգային թարգմանություն, կոլոկացիաներ և ակադեմիական ճշգրտություն',
    titleRu: 'Тонкий перевод, коллокации и академическая точность',
    section: 'Translation',
    level: 'C2',
    summaryHy: 'Անգլերենի, հայերենի և ռուսերենի միջև իմաստային նրբությունների ու կայուն կապակցությունների վարպետություն։',
    objectivesHy: ['Տարբերել բառացի և իմաստային թարգմանությունը', 'Կիրառել C2 կոլոկացիաներ', 'Պահպանել հակիրճություն և ոճ'],
    keyPoints: [
      { en: 'A rigorous audit leaves no room for ambiguity or unverified assumptions.', hy: 'Խիստ աուդիտը տեղ չի թողնում երկիմաստության կամ չստուգված ենթադրությունների համար։', ru: 'Строгий аудит не оставляет места для двусмысленности или непроверенных предположений.' },
    ],
    practicePromptHy: 'Թարգմանեք տեխնիկական պարբերություն հայերենից անգլերեն՝ պահպանելով C2 ոճը։',
  },
];
