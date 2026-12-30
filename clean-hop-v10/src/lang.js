'use strict';

/* A touch screen has no space bar and no Esc: same controls, other words.
   Read at every translation pass, so tests can flip it and re-apply. */
var COARSE = (typeof matchMedia === 'function' &&
              matchMedia('(pointer: coarse)').matches) ||
             (navigator.maxTouchPoints || 0) > 0;

/* ==========================================================================
   Language service. All user-facing strings live in dic/*.json; both
   dictionaries are embedded here so the game translates even when opened as
   a file:// double-click (the JSON files override when served over http).
   ========================================================================== */

class I18n {
  constructor() {
    this.embedded = { ru: {"meta": {"lang": "ru", "name": "Русский"}, "ui": {"title1": "Энерго", "title2": "прыжок", "tagline": "Помоги зверятам сберечь больше энергии — береги Планету!", "howto": "Прыгай на островки и выключай всё, что работает зря!", "howtoCorrected": "Правильно! Свет зря не горит.", "pickHero": "Выбери героя", "difficulty": "Сложность — потяни ползунок", "diffPath": "выключи {n}", "diffAria": "{name}, цель — выключить {n} приборов", "lvlChip": "{name} · цель {n}", "play": "Начать игру", "keysMenu": "Держи <kbd>Пробел</kbd> · отпусти для прыжка", "keysMenuTouch": "Держи палец на экране · отпусти для прыжка", "pauseTitle": "Пауза", "pauseTag": "Отдыхаем — а лишний свет пусть не горит! Энергия сохранится.", "resume": "Продолжить", "toMenu": "В меню", "keysPause": "Пауза — <kbd>Esc</kbd>", "keysPauseTouch": "Пауза — кнопка ⏸ вверху", "again": "Ещё раз", "changeHero": "Сменить героя", "score": "Очки", "best": "Рекорд", "energy": "Энергия", "points": "Очков", "switchedOff": "Выключено", "sparksLabel": "Искорки", "recordLabel": "Рекорд", "newRecord": "Новый рекорд!", "masterBadge": "Мастер выключателей!", "soundOn": "Включить звук", "soundOff": "Выключить звук", "pauseAria": "Пауза", "sunAria": "Солнышко", "overDefault": "Ой-ёй!", "ecoDefault": "Каждый выключенный прибор — помощь Планете!", "energyOf": "{e} из {g}", "energyBeyond": "{e} · цель {g}", "advises": "{voice}{name} советует:", "finishWon": "Финиш пройден!", "finishWonAria": "{name} — финиш пройден"}, "animals": {"kitten": {"name": "Котёнок", "say": "Мяу!"}, "bunny": {"name": "Зайчик", "say": "Пи-пи!"}, "duck": {"name": "Утёнок", "say": "Кря-кря!"}, "fox": {"name": "Лисёнок", "say": "Тяв!"}, "beaver": {"name": "Бобрёнок", "say": "Тр-тр!"}, "dog": {"name": "Собачка", "say": "Гав-гав!"}, "owlet": {"name": "Совёнок", "say": "Угу-угу!"}, "unicorn": {"name": "Единорожек", "say": "И-го-го!"}, "penguin": {"name": "Пингвинёнок", "say": "Фьють-фьють!"}}, "diff": {"super": "Суперпростой", "easy": "Простой", "mid": "Средний", "hard": "Сложный"}, "gadgetLabels": {"lamp": "СВЕТ ВЫКЛ!", "tv": "ТЕЛЕВИЗОР ВЫКЛ!", "charger": "ЗАРЯДКА ВЫКЛ!", "fan": "ВЕНТИЛЯТОР ВЫКЛ!", "iron": "УТЮГ ВЫКЛ!", "garland": "ГИРЛЯНДА ВЫКЛ!"}, "signs": {"start": "СТАРТ", "finish": "ФИНИШ"}, "intro": {"l1": "Ой! Всё включили и забыли выключить!", "l2": "Выключай лишнее — и небо снова станет голубым", "sparksL1": "Осторожно, искры!", "sparksL2": "Не наступай на полоски — перепрыгни."}, "popups": {"finishAhead": "ФИНИШ ВПЕРЕДИ!", "sparks": "ИСКРЫ!", "ouch": "ОЙ-ЁЙ!", "stripOff": "УДЛИНИТЕЛЬ ВЫКЛ! +2", "center": "В ЦЕНТР +2", "sparkPlus": "ИСКОРКА +3", "superHero": "СУПЕР-ЗВЕРЁК!", "secretJump": "СЕКРЕТНЫЙ ПРЫЖОК!", "cool": "КРУТО!", "sleepMode": "СПЯЩИЙ РЕЖИМ", "firefly": "Свет без розетки!"}, "speech": {"dizzy": "Ой, голова кружится!", "wake": "ОЙ! Я НЕ СПЛЮ!", "tickle": "Щекотно!"}, "greet": {"energyDay": "С Днём энергосбережения!", "owlet": "Совёнок видит в темноте — ему лампа не нужна!", "unicorn": "Выключай лишний свет — и звёзды станут ярче!", "penguin": "Бережёшь энергию — и льдинки не тают!"}, "msg": {"start": ["Первый шаг всегда самый трудный. Пробуй ещё!", "Выключишь хоть одну лампочку — уже сбережёшь энергию!", "Ничего страшного: зверята готовы к новой попытке.", "Не спеши с зарядом — и всё получится."], "mid": ["Каждый выключенный прибор — помощь Планете!", "Меньше лишнего света — больше энергии для Планеты.", "Электростанция уже дымит меньше. Ещё разок?", "Маленькие прыжки — большая экономия. Вперёд!", "Искры погасли, удлинители выключены. Так держать!", "Небо светлеет с каждым выключателем. Продолжай!"], "near": ["Батарейка была почти полной! Ещё один заход.", "До финиша оставалось чуть-чуть. Не сдавайся!", "Ещё чуть-чуть — и вся энергия будет сбережена!", "Так близко! Ещё попытка — и школа заработает от солнца."], "win": ["Свет выключен, энергия сбережена — Планета говорит спасибо!", "Электростанция отдыхает, а небо снова голубое. Ура!", "Школа теперь работает от солнца и ветра. Спасибо!", "Вот что бывает, когда никто не оставляет свет зря.", "Всё лишнее выключено. Бабочки прилетели сказать спасибо!"]}, "tips": {"lamp": ["Уходишь из комнаты — *щёлкни выключателем*. Лампочке тоже нужен отдых!", "Днём светло и без лампы: *просто открой шторы*!"], "tv": ["Никто не смотрит? *Выключи телевизор совсем* — пульт оставляет его дремать."], "charger": ["Телефон зарядился? *Вынь зарядку из розетки* — иначе она греется зря."], "fan": ["Уходишь — *выключи вентилятор*. Пустому стулу не жарко!"], "iron": ["Утюг горячий, даже когда не гладит. *Выключил — и он сразу остывает!*"], "garland": ["Гирлянда красивая, но ей тоже нужен отдых. *Выключай, когда уходишь!*"], "strip": ["*Не втыкай много вилок* в один удлинитель — ему тяжело, и он может заискрить.", "Уходишь из дома? *Выключи удлинитель кнопкой* — и все приборы уснут разом.", "Искрит розетка? *Не трогай её и позови взрослых!*"], "any": ["Открываешь холодильник — *закрывай дверцу побыстрее*, пусть холод не убегает!", "Горячая вода — это тоже энергия. *Закрывай кран*, пока чистишь зубы.", "Приборы «спят», но всё равно едят энергию. *Выключай их кнопкой*."], "master": "*Лампа, телевизор, зарядка и вентилятор* — всё выключено! Дома делай так же.", "bedtime": "Уже поздно! *Выключи и этот экран* — зверята тоже идут спать 🌙"}, "over": {"won": "Энергия сбережена!", "wonSecret": "Секретный прыжок!", "lostSparks": "Ой-ёй! Искры!", "spark5": "Ой-ёй! Зато искорок много.", "spark2": "Ой-ёй! Зато искорки пойманы.", "spark1": "Ой-ёй! Зато искорка поймана.", "spark0": "Ой-ёй!", "secretQuiet": "Тсс! Это был секретный прыжок. А энергию береги по-настоящему!", "recordWin": "Новый рекорд — и вся энергия сбережена!", "recordTeam": "Новый рекорд отряда энергосбережения!", "ecoFireworks": "«Сложный» пройден — салют в твою честь!", "ecoNewYear": "С Новым годом! Гирлянду тоже выключаем, когда уходим.", "sparksAllTitle": "Все искорки!", "sparksAll": "Все искорки пойманы — в меню тебя ждёт Единорожек!", "swimTitle": "Буль! Водичка чистая!", "swim": "В чистой воде даже падать весело — вот что даёт сбережённая энергия!", "diverTitle": "Бульк-бульк!", "diver": "Там что, жемчуг? Отпускай, когда колечко на островке!", "penguinFinish": "Это был {n}-й финиш — в меню тебя ждёт Пингвинёнок!"}, "eggs": {"toastFound": "✨ Секрет найден!", "funLines": ["Все секреты найдены! Теперь ты — *мастер энергосбережения*.", "Секретов больше нет… Главный секрет простой: *выключай свет, когда уходишь*!"], "nightAuto": "Сегодня Час Земли!", "nightManual": "Выключили свет — и стало видно звёзды!", "hints": {"secret-jump": "Говорят, если *долго-долго держать прыжок*, можно долететь до самого финиша…", "tickle": "А если в меню *много раз подряд нажать на героя*? Ой, я боюсь щекотки!", "title": "Название игры светится, как лампа. А его можно *выключить*?", "sleep": "Если *долго-долго не прыгать*, я могу задремать…", "master": "Выключи за один забег *лампу, телевизор, зарядку и вентилятор* — получишь медаль!", "diver": "Упадёшь с самого первого прыжка *три раза подряд* — узнаешь секрет. Бульк!", "earth-hour": "Погладь *солнышко в меню три раза* — увидишь, что прячет день.", "choir": "Нажми зверят в меню *слева направо, по порядку* — они споют!", "shades": "Попади *в самый центр островка* несколько раз подряд — будет круто!", "firefly": "Собери *пять искорок* за один забег — прилетит друг.", "cape": "Супер-зверьку положен плащ — *держи прыжок десять секунд*!", "iron": "Говорят, на островках кто-то забыл *утюг*. Найдёшь — выключи!", "earth-hour-real": "Раз в год весь мир выключает свет на час. *Зайди в игру в этот час*!", "owlet": "*Победи каждым зверьком* — кто-то новый прилетит в меню.", "unicorn": "Поймай *все искорки до одной* на уровне «Средний» или «Сложный» — прискачет волшебный друг!", "dizzy": "Сделай *три кувырка подряд* — прыгай в полную силу!", "swim": "Когда вода станет чистой, *упасть в неё* совсем не страшно…", "fireworks": "Дойди до финиша на уровне *«Сложный»* — будет салют!", "jubilee": "Сыграй *десять игр* — в меню будет праздник!", "penguin": "Дойди до финиша *двадцать раз* — приплывёт новый друг!"}}, "banner": {"energyDay": "11 ноября — День энергосбережения!", "jubilee": "Это твоя {n}-я игра! Спасибо, что бережёшь энергию!", "penguin": "Пингвинёнок приплыл! Выбирай его в меню."}, "picker": {"owletAria": "Секретный герой — победи каждым зверьком", "owletBubble": "Победи всех!", "owletTip": "Победи каждым зверьком — и кто-то новый прилетит в меню!", "penguinAria": "Секретный герой — финишей {f} из {n}", "penguinBubble": "Осталось {left}!", "penguinTip": "Доходи до финиша: осталось {left} — и приплывёт новый друг!"}}, be: {"meta": {"lang": "be", "name": "Беларуская"}, "ui": {"title1": "Энерга", "title2": "скачок", "tagline": "Дапамажы звярятам зберагчы больш энергіі — беражы Планету!", "howto": "Скакай на вастроўкі і выключай усё, што працуе дарма!", "howtoCorrected": "Правільна! Святло дарма не гарыць.", "pickHero": "Выберы героя", "difficulty": "Складанасць — пацягні паўзунок", "diffPath": "выключы {n}", "diffAria": "{name}, мэта — выключыць {n} прыбораў", "lvlChip": "{name} · мэта {n}", "play": "Пачаць гульню", "keysMenu": "Трымай <kbd>Прабел</kbd> · адпусці для скачка", "keysMenuTouch": "Трымай палец на экране · адпусці для скачка", "pauseTitle": "Паўза", "pauseTag": "Адпачываем — а лішняе святло хай не гарыць! Энергія захаваецца.", "resume": "Працягнуць", "toMenu": "У меню", "keysPause": "Паўза — <kbd>Esc</kbd>", "keysPauseTouch": "Паўза — кнопка ⏸ уверсе", "again": "Яшчэ раз", "changeHero": "Змяніць героя", "score": "Ачкі", "best": "Рэкорд", "energy": "Энергія", "points": "Ачкоў", "switchedOff": "Выключана", "sparksLabel": "Іскрынкі", "recordLabel": "Рэкорд", "newRecord": "Новы рэкорд!", "masterBadge": "Майстар выключальнікаў!", "soundOn": "Уключыць гук", "soundOff": "Выключыць гук", "pauseAria": "Паўза", "sunAria": "Сонейка", "overDefault": "Ой-ёй!", "ecoDefault": "Кожны выключаны прыбор — дапамога Планеце!", "energyOf": "{e} з {g}", "energyBeyond": "{e} · мэта {g}", "advises": "{voice}{name} раіць:", "finishWon": "Фініш пройдзены!", "finishWonAria": "{name} — фініш пройдзены"}, "animals": {"kitten": {"name": "Кацяня", "say": "Мяў!"}, "bunny": {"name": "Зайчык", "say": "Пі-пі!"}, "duck": {"name": "Качаня", "say": "Кря-кря!"}, "fox": {"name": "Лісаня", "say": "Цяў!"}, "beaver": {"name": "Бабраня", "say": "Тр-тр!"}, "dog": {"name": "Сабачка", "say": "Гаў-гаў!"}, "owlet": {"name": "Саваня", "say": "Угу-угу!"}, "unicorn": {"name": "Аднарожык", "say": "І-га-га!"}, "penguin": {"name": "Пінгвіня", "say": "Фьюць-фьюць!"}}, "diff": {"super": "Суперпросты", "easy": "Просты", "mid": "Сярэдні", "hard": "Складаны"}, "gadgetLabels": {"lamp": "СВЯТЛО ВЫКЛ!", "tv": "ТЭЛЕВІЗАР ВЫКЛ!", "charger": "ЗАРАДКА ВЫКЛ!", "fan": "ВЕНТЫЛЯТАР ВЫКЛ!", "iron": "ПРАС ВЫКЛ!", "garland": "ГІРЛЯНДА ВЫКЛ!"}, "signs": {"start": "СТАРТ", "finish": "ФІНІШ"}, "intro": {"l1": "Ой! Усё ўключылі і забылі выключыць!", "l2": "Выключай лішняе — і неба зноў стане блакітным", "sparksL1": "Асцярожна, іскры!", "sparksL2": "Не наступай на палоскі — пераскочы."}, "popups": {"finishAhead": "ФІНІШ НАПЕРАДЗЕ!", "sparks": "ІСКРЫ!", "ouch": "ОЙ-ЁЙ!", "stripOff": "ПАДАЎЖАЛЬНІК ВЫКЛ! +2", "center": "У ЦЭНТР +2", "sparkPlus": "ІСКРЫНКА +3", "superHero": "СУПЕР-ЗВЯРОК!", "secretJump": "САКРЭТНЫ СКАЧОК!", "cool": "КРУЦЬ!", "sleepMode": "РЭЖЫМ СНУ", "firefly": "Святло без разеткі!"}, "speech": {"dizzy": "Ой, галава кружыцца!", "wake": "ОЙ! Я НЕ СПЮ!", "tickle": "Ласочна!"}, "greet": {"energyDay": "З Днём энергазберажэння!", "owlet": "Саваня бачыць у цемры — яму лямпа не патрэбна!", "unicorn": "Выключай лішняе святло — і зоркі стануць ярэй!", "penguin": "Беражэш энергію — і льдзінкі не тануць!"}, "msg": {"start": ["Першы крок заўсёды самы цяжкі. Паспрабуй яшчэ!", "Не тапчыся на іскрах — пераскоквай!", "Ля хваль няспокайна, ды ты не здавайся!", "Амаль атрымалася! Яшчэ трохі!"], "mid": ["Кожны выключаны прыбор — дапамога Планеце!", "Ты выключваеш усё больш. Планета ўсміхаецца!", "Прыгажэй з кожным скачком!", "Не тапчыся на іскрах — яны балючыя!", "Гарады свецяцца ўсё ярчэй ад выключаных лямп!", "Неба ўжо святлее. Працягвай!"], "near": ["Батарэйка была амаль поўная! Яшчэ адзін заход.", "Ты быў ужо амаль там! Яшчэ адзін скачок!", "Гучыць салют, ты імкніся да фінішу!", "Ты так блізка! Паспрабуй яшчэ!"], "win": ["Святло выключана, энергія збережана — Планета дзякуе!", "Ты збераг столькі энергіі! Усе звяры ганарацца табой!", "Празрыстае неба, чыстая вада — твая заслуга!", "Ты сапраўдны майстар энергазберажэння!", "Фініш! Цяпер ты знаеш, чаму трэба выключыць лішняе!"]}, "tips": {"lamp": ["Ідзеш з пакоя — *пстрыкні выключальнікам*. Лямпачцы таксама трэба адпачыць!", "Лямпачка свеціць — а нікога няма? *Выключы святло*, пусть планета адпачне."], "tv": ["Ніхто не глядзіць? *Выключы тэлевізар зусім* — пульт пакідае яго у рэжыме чакання."], "charger": ["Тэлефон зарадзіўся? *Вынь зарадку з разеткі* — інакш яна грэецца і марнуе энергію."], "fan": ["Ідзеш — *выключы вентылятар*. Пустому крэслу не горача!"], "iron": ["Прас гарачы, нават калі не прасувае. *Выключыў — і ён адразу астыгае.*"], "garland": ["Гірлянда прыгожая, але ёй таксама трэба адпачынак. *Выключай, калі не глядзіш!*"], "strip": ["*Не ўтыкай шмат вілак* у адзін падаўжальнік — яму цяжка, і ён грэецца.", "Уключыў усё ў адзін падаўжальнік? *Не бяспечна!* Трэба расслабляць нагрузку.", "Падаўжальнік з пачуццём меры: *не больш, чым трэба*, і ніколі не ў вадзе."], "any": ["Адкрываеш халадзільнік — *закрывай дзверцы хутчэй*, няхай халод не ўцякае!", "Кіпяціш чайнік? *Налівай вады столькі, колькі трэба* — і чай хутчэй, і энергіі менш.", "Мыць посуд пад струменем? *Закрывай кран*, пакуль намыливай — так беражэш і ваду."], "master": "*Лямпа, тэлевізар, зарадка і вентылятар* — усё выключана! Дома рабі таксама — і ты сапраўдны энергазберагальнік!", "bedtime": "Ужо позна! *Выключы і гэты экран* — звяняты таксама ідуць спаць 🌙"}, "over": {"won": "Энергія збережана!", "wonSecret": "Сакрэтны скачок!", "lostSparks": "Ой-ёй! Іскры!", "spark5": "Ой-ёй! Затое іскрынак шмат.", "spark2": "Ой-ёй! Затое іскрынкі злоўлены.", "spark1": "Ой-ёй! Затое іскрынка злоўлена.", "spark0": "Ой-ёй!", "secretQuiet": "Цш! Гэта быў сакрэтны скачок. А энергію беражы насапраўды!", "recordWin": "Новы рэкорд — і ўся энергія збережана!", "recordTeam": "Новы рэкорд атрада энергазберажэння!", "ecoFireworks": "«Складаны» пройдзены — салют у твой гонар!", "diver": "Ці што, жэмчуг? Адпускай, калі колечка на вастроўку!", "diverTitle": "Бульк-бульк!", "ecoNewYear": "З Новым годам! Гірлянду таксама выключаем, калі сыходзім.", "penguinFinish": "Гэта быў {n}-ы фініш — у меню цябе чакае Пінгвіня!", "sparksAll": "Усе іскрынкі злоўлены — у меню цябе чакае Аднарожык!", "sparksAllTitle": "Усе іскрынкі!", "swim": "У чыстай вадзе нават падаць весела — вось што дае збережаная энергія!", "swimTitle": "Буль! Вадзіца чыстая!"}, "eggs": {"toastFound": "✨ Сакрэт знойдзены!", "funLines": ["Усе сакрэты знойдзены! Цяпер ты — *майстар энергазберажэння*.", "Сакрэтаў больш няма… Галоўны сакрэт просты: *выключай святло, калі сыходзіш*!"], "nightAuto": "Сёння Гадзіна Зямлі!", "nightManual": "Выключылі святло — і стала відно зоркі!", "hints": {"secret-jump": "Кажуць, калі *доўга-доўга трымаць скачок*, можна даляцець далёка!", "tickle": "А калі ў меню *шмат разоў запар націснуць на героя*? Ой, я баюся ласотак!", "title": "Назва гульні свеціцца, як лямпа. А яе можна *выключыць*?", "sleep": "Калі *доўга-доўга не скакаць*, я магу задрымаць…", "master": "Выключы за адзін забег *лямпу, тэлевізар, зарадку і вентылятар*!", "diver": "Упадзеш з самага першага скачка *тры разы запар* — даведаешся сакрэт!", "earth-hour": "Пагладзь *сонейка ў меню тры разы* — убачыш, што хавае дзень!", "choir": "Націскай звярят у меню *злева направа, па парадку* — яны спяваюць!", "shades": "Трапі *у самы цэнтр вастроўка* некалькі разоў запар — будзе сюрпрыз!", "firefly": "Сабяры *пяць іскрынак* за адзін забег — прыляціць сябар.", "cape": "Супер-звярку належыцца плашч — *трымай скачок дзесяць секунд*!", "iron": "Кажуць, на вастроўках хтосьці забыў *прас*. Знойдзеш — выключы!", "earth-hour-real": "Раз у год увесь свет выключае святло на гадзіну. *Зайдзі ў гульню ў гэты час*!", "owlet": "*Перамагі кожным звярком* — нехта новы прыляціць у меню.", "unicorn": "Злаві *ўсе іскрынкі да адной* на ўзроўні «Сярэдні» ці «Складаны» — прыскачэ чароўны сябар!", "dizzy": "Зрабі *тры кувыркі запар* — скакай у поўную сілу!", "swim": "Калі вада стане чыстай, *упасці ў яе* зусім не страшна…", "fireworks": "Дайдзі да фінішу на ўзроўні *«Складаны»* — будзе салют!", "jubilee": "Сыграй *дзесяць гульняў* — у меню будзе свята!", "penguin": "Дайдзі да фінішу *дваццаць разоў* — прыплыве новы сябар!"}}, "banner": {"energyDay": "11 лістапада — Дзень энергазберажэння!", "jubilee": "Гэта твая {n}-я гульня! Дзякуй, што беражэш энергію!", "penguin": "Пінгвіня прыплыло! Выбирай яго ў меню."}, "picker": {"owletAria": "Сакрэтны герой — перамагі кожным звярком", "owletBubble": "Перамагі ўсіх!", "owletTip": "Перамагі кожным звярком — і нехта новы прыляціць у меню!", "penguinAria": "Сакрэтны герой — фінішаў {f} з {n}", "penguinBubble": "Засталося {left}!", "penguinTip": "Даходзь да фінішу: засталося {left} — і прыплыве новы сябар!"}} };
    this.lang = 'ru';
    try {
      var navs = navigator.languages || [navigator.language], beFirst = false;
      for (var ni = 0; ni < navs.length; ni++) {
        if (/^be([-_]|$)/i.test(navs[ni] || '')) { beFirst = true; break; }
      }
      this.lang = localStorage.getItem('cleanhop-lang') || (beFirst ? 'be' : 'ru');
    } catch (e) { /* private mode: stay russian */ }
    if (!this.embedded[this.lang]) this.lang = 'ru';
    this.dic = this.resolve(this.lang);
  }

  clone(o) { return JSON.parse(JSON.stringify(o)); }

  merge(dst, src) {
    for (var k in src) {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k])
          && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) {
        this.merge(dst[k], src[k]);
      } else {
        dst[k] = src[k];
      }
    }
    return dst;
  }

  resolve(code) {
    var base = this.clone(this.embedded.ru);
    if (code !== 'ru' && this.embedded[code]) this.merge(base, this.embedded[code]);
    return base;
  }

  /* dotted-path lookup with {param} interpolation; falls back to russian */
  t(path, params) {
    var node = this.dic, fall = this.embedded.ru, i, keys = path.split('.');
    for (i = 0; i < keys.length && node != null; i++) node = node[keys[i]];
    for (i = 0; i < keys.length && fall != null; i++) fall = fall[keys[i]];
    var v = (typeof node === 'string' || Array.isArray(node)) ? node : fall;
    if (typeof v === 'string' && params) {
      v = v.replace(/\{(\w+)\}/g, function (m, k) { return params[k] != null ? params[k] : m; });
    }
    return v != null ? v : path;
  }

  /* rewrite the translatable data tables in place - the game reads them at
     use time, so hot-switching works without touching a hundred call sites */
  applyData() {
    var k, i, self = this;
    if (typeof ANIMALS !== 'undefined') for (k in ANIMALS) {
      if (this.t('animals.' + k + '.name')) ANIMALS[k].name = this.t('animals.' + k + '.name');
    }
    if (typeof VOICES !== 'undefined') for (k in VOICES) {
      if (this.t('animals.' + k + '.say')) VOICES[k].say = this.t('animals.' + k + '.say');
    }
    if (typeof GADGETS !== 'undefined') for (k in GADGETS) {
      if (this.t('gadgetLabels.' + k)) GADGETS[k].label = this.t('gadgetLabels.' + k);
    }
    if (typeof DIFF_POINTS !== 'undefined') {
      var dk = ['super', 'easy', 'mid', 'hard'];
      for (i = 0; i < DIFF_POINTS.length && i < dk.length; i++) DIFF_POINTS[i].name = this.t('diff.' + dk[i]);
    }
    if (typeof TIPS !== 'undefined') for (k in TIPS) {
      var t = this.t('tips.' + k);
      if (Array.isArray(t)) TIPS[k] = t.slice();
      else if (typeof t === 'string') TIPS[k] = [t];
    }
    if (typeof MSG_START !== 'undefined') {
      if (Array.isArray(this.t('msg.start'))) { MSG_START.length = 0; [].push.apply(MSG_START, this.t('msg.start')); }
      if (Array.isArray(this.t('msg.mid')))   { MSG_MID.length = 0;   [].push.apply(MSG_MID, this.t('msg.mid')); }
      if (Array.isArray(this.t('msg.near')))  { MSG_NEAR.length = 0;  [].push.apply(MSG_NEAR, this.t('msg.near')); }
      if (Array.isArray(this.t('msg.win')))   { MSG_WIN.length = 0;   [].push.apply(MSG_WIN, this.t('msg.win')); }
    }
    this.applyDom();
    if (typeof setDifficulty === 'function' && typeof diffValue !== 'undefined' && document.getElementById('diffName')) {
      setDifficulty(diffValue);   // repaint dial name/chip in the new language
    }
  }

  /* static markup strings: <tag data-l="ui.play"> or data-l-aria for aria-label */
  applyDom() {
    var els = document.querySelectorAll('[data-l]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], key = el.getAttribute('data-l');
      if (COARSE && (key === 'ui.keysMenu' || key === 'ui.keysPause')) key += 'Touch';
      var v = this.t(key);
      if (typeof v === 'string') {
        if (v.indexOf('<') >= 0) el.innerHTML = v; else el.textContent = v;
      }
      var akey = el.getAttribute('data-l-aria');
      if (akey) el.setAttribute('aria-label', this.t(akey));
    }
    var label = this.lang === 'ru' ? 'БЕ' : 'RU';
    ['langBtn', 'langMenuBtn'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.textContent = label;
    });
    document.documentElement.setAttribute('lang', this.lang);
  }

  set(code) {
    if (!this.embedded[code]) return;
    this.lang = code;
    try { localStorage.setItem('cleanhop-lang', code); } catch (e) {}
    this.dic = this.resolve(code);
    this.applyData();
    if (typeof buildPicker === 'function' && typeof elPicker !== 'undefined' && elPicker.childElementCount) {
      buildPicker();  // card names/aria are baked into the DOM at build time
      if (typeof paintPortraits === 'function') paintPortraits();
    }
    /* served over http: the json file may be newer than the embedded copy */
    if (location.protocol !== 'file:' && window.fetch) {
      var self = this;
      fetch('dic/' + ({ ru: 'rus', be: 'bel' })[code] + '.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && self.lang === code) {
          self.embedded[code] = j;
          self.dic = self.resolve(code);
          self.applyData();
        }
      }).catch(function () {});
    }
  }

  toggle() { this.set(this.lang === 'ru' ? 'be' : 'ru'); }

  /* called once at boot, before anything paints */
  init() {
    this.dic = this.resolve(this.lang);
    this.applyData();
    var self = this;
    ['langBtn', 'langMenuBtn'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', function () { self.toggle(); });
    });
    if (this.lang !== 'ru') this.set(this.lang);   // pick up any server-side json override
  }
}

var i18n = new I18n();
