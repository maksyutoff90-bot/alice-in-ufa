/* =========================================================
   ЯЗЫКИ: русский / английский
   ========================================================= */
(function () {
  'use strict';

  const UI = {
    ru: {
      'html.title': 'Знакомство с Россией — история Элис',
      'html.description': 'Пиксельная RPG о девушке из Гонконга, которая прилетела в Россию к любимому и знакомится с городами страны.',

      'title.kicker': 'ИСТОРИЯ ЭЛИС · ГОНКОНГ → РОССИЯ',
      'title.logo1': 'ЗНАКОМСТВО',
      'title.logo2': 'С РОССИЕЙ',
      'title.sub': '8 городов · 8 испытаний · 8 штампов',
      'title.continue': 'Продолжить путь',
      'title.newGame': 'Новая игра',
      'title.howTo': 'Как играть',
      'title.note': 'Элис прилетела из Гонконга к Роберту. Теперь она знакомится с Россией — город за городом, штамп за штампом.',
      'title.foot': 'pixel RPG · 2026 · сделано с любовью к России',

      'hud.nowIn': 'СЕЙЧАС В',
      'hud.knowledge': 'ЗНАНИЯ',
      'hud.stamps': 'ШТАМПЫ',
      'hud.passport': 'Паспорт',
      'hud.route': 'Маршрут',
      'hud.money': 'РУБЛИ',
      'hud.time': 'ВРЕМЯ',
      'hud.day': 'День',
      'hud.evening': 'Вечер',
      'hud.night': 'Ночь',
      'hud.morning': 'Утро',
      'hud.level': 'ур. {n}',
      'hud.soundOn': 'Включить звук',
      'hud.soundOff': 'Выключить звук',
      'hud.help': 'Как играть',
      'hud.phone': 'Роберт',
      'hud.reels': 'Рилсы',
      'hud.reelsAria': 'Reels от Роберта',
      'hud.passportIcon': 'П',
      'hud.routeIcon': 'М',
      'hud.passportAria': 'Паспорт путешественника',
      'hud.routeAria': 'Маршрут по городам',
      'hud.phoneAria': 'Телефон: сообщения от Роберта',
      'hud.langAria': 'Сменить язык / Switch language',

      'location.kicker': 'ДОБРО ПОЖАЛОВАТЬ В',

      'dialogue.next': 'Дальше',
      'dialogue.chooseTip': 'Выбери ответ кнопкой или клавишами 1–3',
      'badge.talk': 'РАЗГОВОР',
      'badge.quiz': 'ИСПЫТАНИЕ',
      'badge.hint': 'ПОДСКАЗКА',
      'badge.stamp': 'ШТАМП',
      'badge.fact': 'ФАКТ',
      'badge.chat': 'РАЗГОВОР',
      'role.landmark': 'достопримечательность',
      'role.fact': 'факт о городе',
      'dialogue.remaining': 'Осталось штампов: {n}. Загляни в «Маршрут» — поезд довезёт.',
      'dialogue.allStampsReturn': 'Все штампы собраны! Возвращайся к Ане в Москву за сертификатом.',
      'dialogue.wrong': 'Не совсем. ',
      'dialogue.factAdded': 'Факт добавлен в паспорт. Любопытство — лучший компас путешественника!',
      'dialogue.factAlready': 'Этот факт уже записан в твоём паспорте. Можно двигаться дальше.',

      'prompt.talk': 'поговорить · {name}',
      'prompt.inspect': 'осмотреть · {title}',
      'prompt.route': 'открыть маршрут',

      'toast.xp': '+{n} знаний',
      'toast.xpLabel': '+{n} знаний · {label}',
      'toast.rank': 'Новое звание: {name}',
      'toast.stamp': 'Штамп получен: {city}',
      'toast.souvenir': 'Сувенир: {name}',
      'toast.allStamps': 'Все 8 штампов собраны! Возвращайся к Ане в Москву.',
      'toast.allStampsMoscow': 'Все штампы собраны — поговори с Аней!',
      'toast.fact': 'Факт записан в паспорт',
      'toast.welcome': 'Добро пожаловать: {city}',
      'toast.keeper': 'Хранитель города: {name}. Найди его на площади.',
      'toast.return': 'С возвращением, Элис!',
      'toast.chat': '+2 знания за беседу',
      'toast.lang': 'Язык: русский',
      'toast.phone': 'Роберт звонил. Нажми на сердечко.',
      'toast.phoneNew': 'Роберт прислал сообщение',
      'label.chat': 'беседа',
      'label.fact': 'факт',
      'label.answer': 'ответ',
      'label.stamp': 'штамп',
      'label.finish': 'путь завершён',
      'label.quest': 'квест',

      'passport.eyebrow': 'ДОКУМЕНТ ПУТЕШЕСТВЕННИКА · ЭЛИС',
      'passport.title': 'Паспорт',
      'passport.statKnowledge': 'знаний',
      'passport.statStamps': 'штампов',
      'passport.statFacts': 'фактов',
      'passport.statSouvenirs': 'сувениров',
      'passport.hint': 'Штамп выдаётся за испытание хранителя города. Достопримечательности дают факты и знания.',
      'passport.close': 'Закрыть',
      'passport.empty': 'ПУСТО',
      'passport.youHere': 'ты здесь',
      'passport.questTest': 'Испытание {n}/2',
      'passport.factFound': 'Факт найден',
      'passport.landmark': 'Достопримечательность',
      'passport.stampYes': 'Штамп есть',
      'passport.stampNo': 'Штампа нет',
      'passport.souvenir': 'Сувенир',
      'passport.noSouvenir': 'Сувенир не найден',
      'passport.stampWord': 'ШТАМП',

      'travel.eyebrow': 'ТРАНССИБИРСКИЙ ЭКСПРЕСС',
      'travel.title': 'Маршрут',
      'travel.hint': 'Поезд домчит в любой город. Штампы и сувениры остаются с тобой.',
      'travel.mapTitle': 'СХЕМА МАРШРУТА · РОССИЯ',
      'travel.mapFooter': 'ПОЕЗД ИДЁТ В ЛЮБОЙ ГОРОД',
      'travel.here': 'ТУТ',
      'travel.go': 'ЕХАТЬ →',
      'travel.stamp': 'ШТАМП',
      'travel.noStamp': '—',
      'travel.notVisited': 'не посещён',
      'travel.train': '{from}  →  {to}',
      'travel.cost': 'Билет: {n} ₽',
      'travel.wallet': 'В кошельке: {n} ₽',
      'toast.noMoney': 'Не хватает денег: нужно {n} ₽. Загляни в аркаду или помоги горожанам.',
      'toast.questNew': 'Новое задание: найди «{item}»',
      'toast.questFound': 'Найдено: «{item}». Верни владельцу!',
      'toast.questDone': 'Квест выполнен! +{n} ₽',
      'quest.prompt': 'подобрать «{item}»',
      'quest.ask': 'Слушай, у меня потерялся {item}. Поможешь найти? Он где-то в городе, а я отблагодарю.',
      'quest.remind': 'Мой {item} всё ещё где-то там. Награда ждёт!',
      'quest.thanks': 'Ты нашла мой {item}! Спасибо огромное. Вот, держи {n} ₽.',
      'quest.after': 'Спасибо ещё раз за {item}! Ты настоящий друг.',
      'quest.arcadeBonus': 'Бонус за победу в аркаде: +{n} ₽!',
      'quest.chipActive': 'Квест активен',
      'quest.chipFound': 'Предмет найден',
      'quest.chipDone': 'Квест выполнен',
      'quest.chipNone': 'Квест не начат',

      'help.eyebrow': 'ИНСТРУКЦИЯ',
      'help.title': 'Как играть',
      'help.goalTitle': 'Цель',
      'help.goalText': 'Посети 8 городов России, пройди испытание каждого хранителя и получи 8 штампов в паспорт. Затем вернись к Ане в Москву.',
      'help.knowledgeTitle': 'Знания и уровни',
      'help.knowledgeText': 'Правильные ответы и осмотр достопримечательностей приносят знания. С уровнем растёт твоё звание — от Новичка до Магистра.',
      'help.controlsTitle': 'Управление',
      'help.keyWalk': 'идти',
      'help.keyRun': 'бежать',
      'help.keyTalk': 'говорить, осматривать',
      'help.keySpace': 'Пробел',
      'help.keyAnswers': 'выбрать ответ',
      'help.keyPassport': 'паспорт',
      'help.keyRoute': 'маршрут',
      'help.keyClose': 'закрыть окно',
      'help.tipTitle': 'Совет',
      'help.tipText': 'Осматривай достопримечательности: за каждый факт дают знания. А если ответил неверно — не беда, можно попробовать снова и узнать объяснение.',
      'help.phoneTitle': 'Звонки и reels',
      'help.phoneText': 'Роберт иногда звонит Элис и присылает короткие пиксельные reels. Отвечай на сообщения и смотри видео — он спрашивает, как дела, и очень скучает.',
      'help.moneyTitle': 'Деньги и аркады',
      'help.moneyText': 'Побеждай в аркадах и выполняй маленькие квесты, чтобы заработать рубли. Билет в другой город стоит 50 ₽, поэтому не забывай про подработку.',
      'help.nightTitle': 'Ночные встречи',
      'help.nightText': 'День и ночь сменяют друг друга. Ночью в тёмных углах иногда появляются гопники — откупиться, убежать или драться? Решай быстро.',
      'help.hint': 'Сенсорное управление включается автоматически на телефоне и планшете.',
      'help.close': 'Понятно',

      'cert.eyebrow': 'ОФИЦИАЛЬНО ПОДТВЕРЖДАЕТСЯ',
      'cert.title': 'ЗНАТОК РОССИИ',
      'cert.lead': 'Сертификат выдаётся Элис из Гонконга, которая прошла все восемь испытаний, собрала штампы и познакомилась с городами России.',
      'cert.seal': 'РФ',
      'cert.statStamps': 'штампов',
      'cert.statKnowledge': 'знаний',
      'cert.statSouvenirs': 'сувениров',
      'cert.statMinutes': 'минут в пути',
      'cert.passport': 'Открыть паспорт',
      'cert.again': 'Начать заново',
      'cert.foot': 'Путешествие окончено — любопытство только начинается.',
      'cert.confirmAgain': 'Начать путешествие заново?',
      'cert.done': 'Роберт уже ждёт тебя в Москве.',
      'cert.from': 'С любовью, Роберт ♥',

      'confirm.newGame': 'Начать новую игру? Текущий прогресс будет потерян.',

      'phone.incoming': 'входящий вызов',
      'phone.online': 'на связи',
      'phone.accept': 'Ответить',
      'phone.later': 'Позже',
      'phone.close': 'До связи',
      'phone.reply': 'Ответить',
      'phone.typing': 'Роберт печатает…',
      'phone.empty': 'Пока тихо. Роберт обещал позвонить.',
      'phone.unread': '1 новое сообщение',
      'phone.today': 'сегодня',
      'phone.you': 'Элис',
      'phone.owner': 'ЭЛИС',
      'phone.missed': 'Роберт звонил. Нажми «Ответить», чтобы открыть сообщение.',

      'arcade.kicker': 'АРКАДА',
      'arcade.start': 'Играть',
      'arcade.again': 'Ещё раз',
      'arcade.exit': 'Выйти',
      'arcade.win': 'Победа!',
      'arcade.lose': 'Попробуй ещё',
      'arcade.scoreLine': 'Счёт: {n}',
      'arcade.bestLine': 'Рекорд: {n}',
      'arcade.newBest': 'Новый рекорд!',
      'arcade.scoreLabel': 'счёт',
      'arcade.livesLabel': 'жизни',
      'arcade.goalLabel': 'цель',
      'arcade.reward': 'Аркада пройдена! +{n} знаний',
      'arcade.rewardBest': 'Новый рекорд! +{n} знаний',
      'arcade.label': 'аркада',
      'arcade.playPrompt': 'играть в аркаду',
      'arcade.chip': 'Аркада: {n}',
      'arcade.noChip': 'Аркада не сыграна',
      'arcade.press': 'Нажми «Играть», чтобы начать',
      'arcade.controls.runner': 'Пробел / ↑ — прыжок · ↓ — присесть',
      'arcade.controls.catcher': '← → — движение',
      'arcade.controls.bridge': 'Пробел — остановить стрелку',
      'arcade.controls.slalom': '← → — перестроиться',
      'arcade.touchHint': 'На телефоне — кнопки под экраном',
      'arcade.moscow.title': 'Метро-дэш',
      'arcade.moscow.how': 'Прыгай через медведей и матрёшек, приседай под летящими шприцами и доберись до конца платформы!',
      'arcade.spb.title': 'Разведи мосты',
      'arcade.spb.how': 'Останови стрелку в зелёной зоне, чтобы корабль прошёл.',
      'arcade.kazan.title': 'Эчпочмак-ловец',
      'arcade.kazan.how': 'Лови эчпочмаки в корзину и не лови сапоги.',
      'arcade.ekb.title': 'Самоцветы',
      'arcade.ekb.how': 'Собирай уральские самоцветы, избегай камней.',
      'arcade.nsk.title': 'Метромост',
      'arcade.nsk.how': 'Прыгай через самовары и медведей, приседай под шприцами на мосту над Обью.',
      'arcade.vlad.title': 'Крабы и медузы',
      'arcade.vlad.how': 'Лови крабов и уворачивайся от медуз.',
      'arcade.sochi.title': 'Олимпийский слалом',
      'arcade.sochi.how': 'Проезжай через ворота, не задевай деревья.',
      'arcade.murmansk.title': 'Северное сияние',
      'arcade.murmansk.how': 'Лови звёзды сияния, не задевай тучи.',

      'gopnik.kicker': 'СОБЫТИЕ · ТЁМНЫЙ УГОЛ',
      'gopnik.title': 'Гопники',
      'gopnik.meet': 'Слышь, красавица! Ты чья такая? С какого района?',
      'gopnik.pay': 'Отдать 50 ₽',
      'gopnik.run': 'Убежать',
      'gopnik.fight': 'Драться',
      'gopnik.runHint': 'Останови бегунок в зелёной зоне!',
      'gopnik.fightHint': 'Ударь в нужный момент!',
      'gopnik.strike': 'Ударить!',
      'gopnik.payResult': 'Гопники забрали 50 ₽ и ушли довольные. Дешёвый урок.',
      'gopnik.runWin': 'Ты нырнула в переулок и убежала! Минус ноль рублей, плюс адреналин.',
      'gopnik.runLose': 'Они догнали тебя и вытрясли 30 ₽. В следующий раз — быстрее.',
      'gopnik.fightWin': 'Ты так посмотрела, что гопники извинились и дали 30 ₽ на чай.',
      'gopnik.fightLose': 'Драка не задалась. Пришлось отдать 40 ₽.',
      'gopnik.close': 'Уйти',
      'gopnik.tooPoor': 'Денег нет — придётся бежать или драться.',
      'gopnik.escape': 'Тёмный угол опустел. Гопники растворились в ночи.',
      'gopnik.lose': 'Тёмный угол опустел. Кошелёк тоже стал легче.',
      'gopnik.prompt': 'В тёмном углу кто-то шевелится…',

      'toast.reel': 'Роберт прислал reels',
      'reels.empty': 'Роберт пока не присылал reels.',
      'reels.close': 'Закрыть',
      'reels.meta': 'Роберт · reels · {n} сек',
      'reels.cat.cute': 'милое',
      'reels.cat.funny': 'смешное',
      'reels.cat.spicy': 'дерзкое',
      'reels.cat.crazy': 'безумное',
      'reel.0.caption': 'Привет из снежной Москвы. Держу твой подарок — тебя не хватает.',
      'reel.1.caption': 'Решил сварить борщ. Кажется, борщ победил.',
      'reel.2.caption': 'Открываю матрёшку за матрёшкой… а внутри — я с цветами.',
      'reel.3.caption': 'Заказал такси в Москве. Такси приехало. Всё в порядке.',
      'reel.4.caption': 'Скучаю. И немного дразнюсь. Приезжай скорее.',
      'reel.5.caption': 'Пока тебя нет, я нашёл нового друга. Он носит твой шарф.',
      'reel.6.caption': 'Учу русский. «Шла Саша по шоссе…» Дальше — без меня.',
      'reel.7.caption': 'Кот говорит, что тоже скучает. И что я плохо мою чашки.',

      'intro.skip': 'Пропустить вступление',
      'intro.kicker1': 'ГОНКОНГ · НЕДАВНО',
      'intro.line1': 'Элис смотрела на огни Виктории и держала билет в одну сторону.',
      'intro.kicker2': 'ПЕРЕЛЁТ',
      'intro.line2': '8 000 километров, три фильма и одно очень скучающее сердце.',
      'intro.kicker3': 'МОСКВА',
      'intro.line3': 'Роберт ждал в аэропорту с шапкой, какао и сердцем нараспашку.',
      'intro.kicker4': 'ТЕПЕРЬ',
      'intro.line4': 'Россия — новая глава истории Элис.',
      'intro.title': 'ЗНАКОМСТВО С РОССИЕЙ',
      'intro.subtitle': 'История Элис · Гонконг → Россия',
      'intro.start': 'В путь!',
      'intro.lang': 'EN',

      'rotate.hint': 'Лучше играть в горизонтальном положении',
      'loading.text': 'Собираем чемодан',
      'common.close': 'Закрыть'
    },

    en: {
      'html.title': 'Discover Russia — Alice’s story',
      'html.description': 'A pixel RPG about a girl from Hong Kong who moves to Russia to be with the man she loves and discovers the country one city at a time.',

      'title.kicker': 'ALICE’S STORY · HONG KONG → RUSSIA',
      'title.logo1': 'DISCOVER',
      'title.logo2': 'RUSSIA',
      'title.sub': '8 cities · 8 challenges · 8 stamps',
      'title.continue': 'Continue journey',
      'title.newGame': 'New game',
      'title.howTo': 'How to play',
      'title.note': 'Alice flew from Hong Kong to be with Robert. Now she is discovering Russia — one city, one stamp at a time.',
      'title.foot': 'pixel RPG · 2026 · made with love for Russia',

      'hud.nowIn': 'NOW IN',
      'hud.knowledge': 'KNOWLEDGE',
      'hud.stamps': 'STAMPS',
      'hud.passport': 'Passport',
      'hud.route': 'Route',
      'hud.money': 'RUBLES',
      'hud.time': 'TIME',
      'hud.day': 'Day',
      'hud.evening': 'Evening',
      'hud.night': 'Night',
      'hud.morning': 'Morning',
      'hud.level': 'lv. {n}',
      'hud.soundOn': 'Turn sound on',
      'hud.soundOff': 'Turn sound off',
      'hud.help': 'How to play',
      'hud.phone': 'Robert',
      'hud.reels': 'Reels',
      'hud.reelsAria': 'Reels from Robert',
      'hud.passportIcon': 'P',
      'hud.routeIcon': 'R',
      'hud.passportAria': 'Traveler passport',
      'hud.routeAria': 'City route',
      'hud.phoneAria': 'Phone: messages from Robert',
      'hud.langAria': 'Switch language / Сменить язык',

      'location.kicker': 'WELCOME TO',

      'dialogue.next': 'Next',
      'dialogue.chooseTip': 'Pick an answer with a button or keys 1–3',
      'badge.talk': 'TALK',
      'badge.quiz': 'CHALLENGE',
      'badge.hint': 'HINT',
      'badge.stamp': 'STAMP',
      'badge.fact': 'FACT',
      'badge.chat': 'CHAT',
      'role.landmark': 'landmark',
      'role.fact': 'city fact',
      'dialogue.remaining': 'Stamps left: {n}. Check “Route” — the train will take you there.',
      'dialogue.allStampsReturn': 'All stamps collected! Return to Anya in Moscow for your certificate.',
      'dialogue.wrong': 'Not quite. ',
      'dialogue.factAdded': 'Fact added to your passport. Curiosity is a traveller’s best compass!',
      'dialogue.factAlready': 'This fact is already in your passport. You can move on.',

      'prompt.talk': 'talk to {name}',
      'prompt.inspect': 'inspect · {title}',
      'prompt.route': 'open route',

      'toast.xp': '+{n} knowledge',
      'toast.xpLabel': '+{n} knowledge · {label}',
      'toast.rank': 'New rank: {name}',
      'toast.stamp': 'Stamp earned: {city}',
      'toast.souvenir': 'Souvenir: {name}',
      'toast.allStamps': 'All 8 stamps collected! Return to Anya in Moscow.',
      'toast.allStampsMoscow': 'All stamps collected — talk to Anya!',
      'toast.fact': 'Fact added to your passport',
      'toast.welcome': 'Welcome to {city}',
      'toast.keeper': 'City keeper: {name}. Find them on the square.',
      'toast.return': 'Welcome back, Alice!',
      'toast.chat': '+2 knowledge for a chat',
      'toast.lang': 'Language: English',
      'toast.phone': 'Robert called. Tap the heart.',
      'toast.phoneNew': 'Robert sent you a message',
      'label.chat': 'chat',
      'label.fact': 'fact',
      'label.answer': 'answer',
      'label.stamp': 'stamp',
      'label.finish': 'journey complete',
      'label.quest': 'quest',

      'passport.eyebrow': 'TRAVELER’S DOCUMENT · ALICE',
      'passport.title': 'Passport',
      'passport.statKnowledge': 'knowledge',
      'passport.statStamps': 'stamps',
      'passport.statFacts': 'facts',
      'passport.statSouvenirs': 'souvenirs',
      'passport.hint': 'A stamp is awarded for each city keeper’s challenge. Landmarks give you facts and knowledge.',
      'passport.close': 'Close',
      'passport.empty': 'EMPTY',
      'passport.youHere': 'you are here',
      'passport.questTest': 'Challenge {n}/2',
      'passport.factFound': 'Fact found',
      'passport.landmark': 'Landmark',
      'passport.stampYes': 'Stamped',
      'passport.stampNo': 'No stamp',
      'passport.souvenir': 'Souvenir',
      'passport.noSouvenir': 'No souvenir yet',
      'passport.stampWord': 'STAMP',

      'travel.eyebrow': 'TRANS-SIBERIAN EXPRESS',
      'travel.title': 'Route',
      'travel.hint': 'The train will take you to any city. Your stamps and souvenirs travel with you.',
      'travel.mapTitle': 'ROUTE MAP · RUSSIA',
      'travel.mapFooter': 'THE TRAIN GOES TO ANY CITY',
      'travel.here': 'HERE',
      'travel.go': 'GO →',
      'travel.stamp': 'STAMP',
      'travel.noStamp': '—',
      'travel.notVisited': 'not visited',
      'travel.train': '{from}  →  {to}',
      'travel.cost': 'Ticket: {n} ₽',
      'travel.wallet': 'Wallet: {n} ₽',
      'toast.noMoney': 'Not enough money: you need {n} ₽. Try the arcade or help the locals.',
      'toast.questNew': 'New quest: find “{item}”',
      'toast.questFound': 'Found “{item}”. Return it to its owner!',
      'toast.questDone': 'Quest complete! +{n} ₽',
      'quest.prompt': 'pick up “{item}”',
      'quest.ask': 'Hey, I lost my {item}. Could you help me find it? It’s somewhere in the city — I’ll make it worth your while.',
      'quest.remind': 'My {item} is still out there somewhere. The reward is waiting!',
      'quest.thanks': 'You found my {item}! Thank you so much. Here, take {n} ₽.',
      'quest.after': 'Thanks again for my {item}! You’re a real friend.',
      'quest.arcadeBonus': 'Arcade victory bonus: +{n} ₽!',
      'quest.chipActive': 'Quest active',
      'quest.chipFound': 'Item found',
      'quest.chipDone': 'Quest done',
      'quest.chipNone': 'No quest',

      'help.eyebrow': 'INSTRUCTIONS',
      'help.title': 'How to play',
      'help.goalTitle': 'Your goal',
      'help.goalText': 'Visit 8 Russian cities, pass each keeper’s challenge and collect 8 passport stamps. Then return to Anya in Moscow.',
      'help.knowledgeTitle': 'Knowledge & ranks',
      'help.knowledgeText': 'Correct answers and landmark visits earn knowledge. Your rank grows from Novice all the way to Master.',
      'help.controlsTitle': 'Controls',
      'help.keyWalk': 'walk',
      'help.keyRun': 'run',
      'help.keyTalk': 'talk, inspect',
      'help.keySpace': 'Space',
      'help.keyAnswers': 'choose an answer',
      'help.keyPassport': 'passport',
      'help.keyRoute': 'route',
      'help.keyClose': 'close a window',
      'help.tipTitle': 'Tip',
      'help.tipText': 'Inspect the landmarks: every fact gives you knowledge. If you answer wrong, don’t worry — you can try again and learn why.',
      'help.phoneTitle': 'Calls & reels',
      'help.phoneText': 'Robert sometimes calls Alice and sends short pixel reels. Reply to his messages and watch the videos — he asks how she is doing and misses her a lot.',
      'help.moneyTitle': 'Money & arcades',
      'help.moneyText': 'Win arcade games and complete small quests to earn rubles. A ticket to another city costs 50 ₽, so remember to earn some cash.',
      'help.nightTitle': 'Night encounters',
      'help.nightText': 'Day and night change as you travel. At night, gopniks sometimes appear in dark corners — pay them off, run or fight? Decide fast.',
      'help.hint': 'Touch controls appear automatically on phones and tablets.',
      'help.close': 'Got it',

      'cert.eyebrow': 'OFFICIALLY CONFIRMED',
      'cert.title': 'RUSSIA EXPERT',
      'cert.lead': 'Awarded to Alice from Hong Kong, who passed all eight challenges, collected every stamp and got to know the cities of Russia.',
      'cert.seal': 'RU',
      'cert.statStamps': 'stamps',
      'cert.statKnowledge': 'knowledge',
      'cert.statSouvenirs': 'souvenirs',
      'cert.statMinutes': 'minutes on the road',
      'cert.passport': 'Open passport',
      'cert.again': 'Start over',
      'cert.foot': 'The journey is over — curiosity is just beginning.',
      'cert.confirmAgain': 'Start the journey over again?',
      'cert.done': 'Robert is already waiting for you in Moscow.',
      'cert.from': 'With love, Robert ♥',

      'confirm.newGame': 'Start a new game? Your current progress will be lost.',

      'phone.incoming': 'incoming call',
      'phone.online': 'on the line',
      'phone.accept': 'Answer',
      'phone.later': 'Later',
      'phone.close': 'Bye for now',
      'phone.reply': 'Reply',
      'phone.typing': 'Robert is typing…',
      'phone.empty': 'Quiet for now. Robert promised to call.',
      'phone.unread': '1 new message',
      'phone.today': 'today',
      'phone.you': 'Alice',
      'phone.owner': 'ALICE',
      'phone.missed': 'Robert called. Tap “Answer” to open his message.',

      'arcade.kicker': 'ARCADE',
      'arcade.start': 'Play',
      'arcade.again': 'Play again',
      'arcade.exit': 'Exit',
      'arcade.win': 'You win!',
      'arcade.lose': 'Try again',
      'arcade.scoreLine': 'Score: {n}',
      'arcade.bestLine': 'Best: {n}',
      'arcade.newBest': 'New best!',
      'arcade.scoreLabel': 'score',
      'arcade.livesLabel': 'lives',
      'arcade.goalLabel': 'goal',
      'arcade.reward': 'Arcade cleared! +{n} knowledge',
      'arcade.rewardBest': 'New best! +{n} knowledge',
      'arcade.label': 'arcade',
      'arcade.playPrompt': 'play the arcade',
      'arcade.chip': 'Arcade: {n}',
      'arcade.noChip': 'Arcade not played',
      'arcade.press': 'Press Play to start',
      'arcade.controls.runner': 'Space / ↑ — jump · ↓ — duck',
      'arcade.controls.catcher': '← → — move',
      'arcade.controls.bridge': 'Space — stop the needle',
      'arcade.controls.slalom': '← → — change lane',
      'arcade.touchHint': 'On touch screens use the buttons below',
      'arcade.moscow.title': 'Metro Dash',
      'arcade.moscow.how': 'Jump over bears and matryoshkas, duck under flying syringes and reach the end of the platform!',
      'arcade.spb.title': 'Raise the Bridges',
      'arcade.spb.how': 'Stop the needle in the green zone so the ship can pass.',
      'arcade.kazan.title': 'Echpochmak Catcher',
      'arcade.kazan.how': 'Catch echpochmaks in your basket — and don’t catch boots.',
      'arcade.ekb.title': 'Gem Rush',
      'arcade.ekb.how': 'Collect Ural gemstones and avoid the rocks.',
      'arcade.nsk.title': 'Metro Bridge',
      'arcade.nsk.how': 'Jump over samovars and bears, duck under syringes on the bridge across the Ob.',
      'arcade.vlad.title': 'Crabs & Jellyfish',
      'arcade.vlad.how': 'Catch crabs and dodge the jellyfish.',
      'arcade.sochi.title': 'Olympic Slalom',
      'arcade.sochi.how': 'Pass through the gates and don’t hit the trees.',
      'arcade.murmansk.title': 'Northern Lights',
      'arcade.murmansk.how': 'Catch aurora stars and avoid the snow clouds.',

      'gopnik.kicker': 'EVENT · A DARK CORNER',
      'gopnik.title': 'Gopniki',
      'gopnik.meet': 'Hey, pretty girl! Who do you belong to? What block are you from?',
      'gopnik.pay': 'Give 50 ₽',
      'gopnik.run': 'Run',
      'gopnik.fight': 'Fight',
      'gopnik.runHint': 'Stop the slider in the green zone!',
      'gopnik.fightHint': 'Strike at the right moment!',
      'gopnik.strike': 'Strike!',
      'gopnik.payResult': 'The gopniks took 50 ₽ and left, satisfied. A cheap lesson.',
      'gopnik.runWin': 'You slipped into the alley and escaped! Minus zero rubles, plus adrenaline.',
      'gopnik.runLose': 'They caught you and shook out 30 ₽. Be faster next time.',
      'gopnik.fightWin': 'You stared them down so hard that they apologised and gave you 30 ₽ for tea.',
      'gopnik.fightLose': 'The fight didn’t go well. You had to hand over 40 ₽.',
      'gopnik.close': 'Leave',
      'gopnik.tooPoor': 'No money — you’ll have to run or fight.',
      'gopnik.escape': 'The dark corner is empty. The gopniks melted into the night.',
      'gopnik.lose': 'The dark corner is empty. Your wallet feels lighter too.',
      'gopnik.prompt': 'Something stirs in the dark corner…',

      'toast.reel': 'Robert sent you a reel',
      'reels.empty': 'Robert hasn’t sent any reels yet.',
      'reels.close': 'Close',
      'reels.meta': 'Robert · reel · {n}s',
      'reels.cat.cute': 'cute',
      'reels.cat.funny': 'funny',
      'reels.cat.spicy': 'cheeky',
      'reels.cat.crazy': 'crazy',
      'reel.0.caption': 'Hello from snowy Moscow. I’m holding your gift — and missing you.',
      'reel.1.caption': 'Tried to cook borscht. I think the borscht won.',
      'reel.2.caption': 'Opening doll after doll… and inside is me, with flowers.',
      'reel.3.caption': 'Ordered a taxi in Moscow. The taxi arrived. Everything is fine.',
      'reel.4.caption': 'Missing you. And teasing you a little. Come back soon.',
      'reel.5.caption': 'While you’re away I made a new friend. He’s wearing your scarf.',
      'reel.6.caption': 'Learning Russian. “Sasha walked along the highway…” The rest is history.',
      'reel.7.caption': 'The cat says he misses you too. And that I don’t wash the cups.',

      'intro.skip': 'Skip intro',
      'intro.kicker1': 'HONG KONG · NOT LONG AGO',
      'intro.line1': 'Alice watched the Victoria Harbour lights, holding a one-way ticket.',
      'intro.kicker2': 'THE FLIGHT',
      'intro.line2': '8,000 kilometres, three movies and one very lovesick heart.',
      'intro.kicker3': 'MOSCOW',
      'intro.line3': 'Robert was waiting at the airport with a warm hat, hot cocoa and an open heart.',
      'intro.kicker4': 'NOW',
      'intro.line4': 'Russia is the next chapter of Alice’s story.',
      'intro.title': 'DISCOVER RUSSIA',
      'intro.subtitle': 'Alice’s story · Hong Kong → Russia',
      'intro.start': 'Let’s go!',
      'intro.lang': 'RU',

      'rotate.hint': 'Landscape mode is more comfortable',
      'loading.text': 'Packing the suitcase',
      'common.close': 'Close'
    }
  };

  const LEVELS = {
    ru: ['Новичок', 'Путешественник', 'Турист', 'Краевед', 'Знаток', 'Магистр'],
    en: ['Novice', 'Traveler', 'Tourist', 'Local Expert', 'Connoisseur', 'Master']
  };

  const PHONE = {
    ru: {
      messages: [
        'Привет, Элис! Как долетела? Я уже скучаю. В Москве холодно, но я купил тебе шапку ❤',
        'Ты как там, солнце? Видел твоё фото у собора — ты сияешь ярче куполов.',
        'Скучаю по нашим прогулкам у Виктории. Но теперь у нас будут новые — по России.',
        'Как дела, любимая? Если замёрзла — представь, что я держу тебя за руку.',
        'Я тут сварил борщ. Получилось… интересно. Приезжай спасать.',
        'Ты уже пробовала эчпочмак? Если нет — я знаю, куда мы пойдём, когда встретимся.',
        'Мне нравится, что ты теперь ближе. Даже если между нами пока поезд и полстраны.',
        'Как твой русский? Если что, «скучаю» — это про меня.',
        'Сегодня видел снег и сразу подумал о тебе. В Гонконге такого не бывает.',
        'Не забывай отдыхать, путешественница. Я жду тебя в Москве с какао.',
        'Ты знаешь, что я люблю тебя больше, чем пельмени? А я их очень люблю.',
        'Расскажи, какой город понравился больше всего. Я всё записываю, чтобы потом сводить тебя туда.',
        'Мне снилось, что мы едем на поезде и едим вафли. Проснулся — а тебя нет. Приезжай.',
        'Как настроение? У меня — «скучаю по Элис». Это официальный диагноз.',
        'Я горжусь тобой. Ты уехала за тысячи километров и не боишься. Я рядом, даже если далеко.',
        'Если увидишь северное сияние — загадай желание. Я уже загадал: ты и я.',
        'Ты как, звёздочка? Я тут учусь готовить по-твоему. Пока получается по-моему.',
        'Скучаю. Просто скучаю. Без повода и очень сильно.',
        'Когда вернёшься, устроим свидание в Москве. Платье не нужно, шапка нужна.',
        'Я люблю тебя. И это единственное, что не зависит от погоды.',
        'Как тебе {city}? Я гуглил фотографии и уже завидую тебе.',
        'Если бы я мог, я бы сейчас телепортировался к тебе. Но пока — только звоню и скучаю.',
        'Элис, ты не забыла, что я тебя люблю? Просто напоминаю. На всякий случай.',
        'Сегодня весь день думаю о тебе. Это, в общем-то, обычный день.'
      ],
      replies: [
        'У меня всё хорошо! Скучаю по тебе ещё сильнее ❤',
        'Собираю штампы и думаю о тебе. Скоро увидимся!',
        'Тут красиво, но без тебя холоднее. Целую!'
      ],
      follow: [
        'Я тоже считаю минуты до нашей встречи.',
        'Береги себя, моя путешественница. И шапку не снимай.',
        'Скоро обниму — обещаю. Очень скоро.',
        'Ты моё северное сияние. Даже в Москве.',
        'Я уже придумал, куда мы пойдём, когда ты вернёшься.',
        'Целую тебя крепко-крепко. До связи, звёздочка.',
        'Ты у меня самая смелая. Я рядом.',
        'Купи себе что-нибудь вкусное. Это приказ от Роберта.'
      ]
    },
    en: {
      messages: [
        'Hey Alice! How was the flight? I miss you already. It’s cold in Moscow, but I bought you a hat ❤',
        'How are you, sunshine? I saw your photo by the cathedral — you shine brighter than the domes.',
        'I miss our walks by Victoria Harbour. But now we’ll have new ones — all across Russia.',
        'How’s my favourite traveler? If you’re cold, imagine me holding your hand.',
        'I made borscht today. It turned out… interesting. Come rescue me.',
        'Have you tried echpochmak yet? If not, I know exactly where we’re going when you get back.',
        'I love that you’re closer now. Even if there’s a train and half a country between us.',
        'How’s your Russian? Just so you know, “skuchayu” means “I miss you”.',
        'It snowed today and I thought of you immediately. Hong Kong never gets this.',
        'Don’t forget to rest, little traveler. I’m waiting in Moscow with hot cocoa.',
        'Did you know I love you more than pelmeni? And I really love pelmeni.',
        'Tell me which city you liked best. I’m writing it down so I can take you there later.',
        'I dreamed we were on a train eating waffles. I woke up and you weren’t there. Come back.',
        'How’s your mood? Mine is officially “missing Alice” syndrome.',
        'I’m proud of you. You flew thousands of kilometres and you’re not scared. I’m with you.',
        'If you see the northern lights, make a wish. Mine is already made: you and me.',
        'How are you, star? I’m trying to cook your recipes. So far they taste like mine.',
        'I miss you. Just miss you. No reason. Very much.',
        'When you come back we’ll have a date in Moscow. No dress needed — a hat is essential.',
        'I love you. That’s the one thing the weather can’t change.',
        'How do you like {city}? I googled photos and I’m already jealous.',
        'If I could teleport to you right now, I would. For now, I can only call and miss you.',
        'Alice, you haven’t forgotten that I love you, right? Just reminding you. Just in case.',
        'I’ve been thinking about you all day. Which is, honestly, a very normal day.'
      ],
      replies: [
        'I’m doing great! Missing you even more ❤',
        'Collecting stamps and thinking of you. See you soon!',
        'It’s beautiful here, but colder without you. Kisses!'
      ],
      follow: [
        'I’m counting the minutes until I see you.',
        'Take care, my traveler. And don’t take off that hat.',
        'I’ll hug you soon — promise. Very soon.',
        'You’re my northern lights. Even in Moscow.',
        'I already know where we’re going when you get back.',
        'Sending you a big hug. Talk soon, star.',
        'You’re the bravest person I know. I’m right here.',
        'Buy yourself something tasty. That’s an order from Robert.'
      ]
    }
  };

  const STORE_KEY = 'russia-rpg-lang';
  const listeners = [];
  let urlLang = null;
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'ru' || q === 'en') urlLang = q;
  } catch (e) { /* ignore */ }

  let saved = null;
  try { saved = localStorage.getItem(STORE_KEY); } catch (e) { /* ignore */ }
  let lang = saved === 'ru' || saved === 'en' ? saved : urlLang;
  if (!lang) {
    const nav = (navigator.language || 'ru').toLowerCase();
    lang = nav.indexOf('ru') === 0 ? 'ru' : 'en';
  }

  function t(key, vars) {
    let s = (UI[lang] && UI[lang][key]) || (UI.ru && UI.ru[key]) || key;
    if (vars) {
      for (const k in vars) s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
    }
    return s;
  }

  function levelName(i) {
    const arr = LEVELS[lang] || LEVELS.ru;
    return arr[i] || arr[0];
  }

  function applyStatic() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (val != null) el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });
    document.documentElement.lang = lang;
    document.title = t('html.title');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('html.description'));
    updateLangButtons();
  }

  function updateLangButtons() {
    const label = lang.toUpperCase();
    const title = lang === 'ru'
      ? 'Язык: русский · switch to English'
      : 'Language: English · переключить на русский';
    ['btnLang', 'btnLangTitle'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.textContent = label; el.setAttribute('title', title); }
    });
  }

  function setLang(next) {
    if (next !== 'ru' && next !== 'en') return;
    if (next === lang) return;
    lang = next;
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* ignore */ }
    applyStatic();
    listeners.forEach(fn => { try { fn(lang); } catch (e) { console.error(e); } });
  }

  function toggleLang() {
    setLang(lang === 'ru' ? 'en' : 'ru');
    return lang;
  }

  window.I18N = {
    get lang() { return lang; },
    t, levelName, applyStatic, setLang, toggleLang,
    phone: () => PHONE[lang] || PHONE.ru,
    onChange: (fn) => listeners.push(fn)
  };
})();
