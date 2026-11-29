/* =========================================================
   ENGLISH CONTENT OVERLAY (cities, keepers, visitors)
   ========================================================= */
(function () {
  'use strict';

  window.GAME_EN = {
    cities: {
      moscow: {
        name: 'Moscow',
        stampLabel: 'MSK',
        tag: 'Heart of Russia',
        welcome: 'The capital where the journey begins.',
        souvenir: 'Kremlin fridge magnet',
        npc: {
          name: 'Anya',
          role: 'city guide',
          greeting: [
            'Hi, Alice! Robert wrote that you flew in from Hong Kong. Welcome to Moscow!',
            'I’m Anya, a city guide. Your introduction to Russia starts here: each city challenge earns you a stamp in your passport.',
            'Collect all eight and come back — I’ll give you the “Russia Expert” certificate. Let’s start with Moscow!'
          ],
          questions: [
            {
              q: 'Which cathedral on Red Square is famous for its colourful domes?',
              options: ['St. Basil’s Cathedral', 'St. Isaac’s Cathedral', 'Kazan Cathedral'],
              hint: 'Hint: it was built under Ivan the Terrible, and no two domes are alike.',
              ok: 'Correct! St. Basil’s Cathedral was built in 1555–1561. It has 11 churches, and every dome pattern is unique.'
            },
            {
              q: 'What is the main square of the country called?',
              options: ['Red Square', 'Palace Square', 'Peace Square'],
              hint: 'Hint: parades take place here, and the Kremlin is right next door.',
              ok: 'Exactly! Red Square is Russia’s main square. People celebrate, stroll and welcome the New Year here.'
            }
          ],
          outro: [
            'Moscow’s stamp is in your passport! A great start, Alice.',
            'Next, pick a route. The train is waiting at the station, and the city map is under “Route”.'
          ],
          after: [
            'Moscow’s stamp is already in your passport. You can admire the cathedral or check the route.',
            'When all eight stamps are collected, come back — I’ll hand you the “Russia Expert” certificate.'
          ],
          final: [
            'Wow! All eight stamps! You travelled across Russia from Murmansk to Vladivostok, Alice.',
            'Robert is already waiting for you in Moscow. And I think he has prepared something special.',
            'Here is your certificate. You are officially a Russia Expert!'
          ]
        },
        props: [
          { title: 'St. Basil’s Cathedral', fact: 'St. Basil’s Cathedral (Pokrovsky Cathedral) was built in 1555–1561 by order of Ivan the Terrible. It is 65 metres tall and contains 11 churches.' },
          {},
          { title: 'Yaroslavsky Station' },
          {}, {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Boris', role: 'tourist photographer',
            hello: 'Hi! I’m Boris. I’ve been photographing Moscow for twenty years.',
            lines: [
              'A traffic jam on the Garden Ring isn’t a jam — it’s the Moscow way of getting to know your neighbours.',
              'Moscow metro has more than 250 stations. They say if you visit them all, you get a diploma… and a blister.',
              'I’ve photographed the Kremlin forty times. Every photo has tourists photographing the Kremlin.'
            ]
          },
          {
            name: 'Liza', role: 'schoolgirl',
            hello: 'Oh, hi! You’re Alice from Hong Kong, right? That’s so cool!',
            lines: [
              'The Moscow metro is over 85 years old, and trains come every 90 seconds.',
              'More than 13 million people live in Moscow. Put them in a line and it would reach Vladivostok!',
              'The oldest metro station is Sokolniki. It opened in 1935.'
            ],
            quest: { item: 'heart keyring' }
          }
        ]
      },

      spb: {
        name: 'Saint Petersburg',
        stampLabel: 'SPB',
        tag: 'Cultural Capital',
        welcome: 'A city of bridges, canals and white nights.',
        souvenir: 'Drawbridge postcard',
        npc: {
          name: 'Pyotr',
          role: 'artist',
          greeting: [
            'Ah, Saint Petersburg! A city of bridges, mist and white nights.',
            'You must be Alice from Hong Kong? Robert told me you came to discover Russia. Let’s see how well you know my city.'
          ],
          questions: [
            {
              q: 'Which river flows through Saint Petersburg?',
              options: ['Neva', 'Volga', 'Ob'],
              hint: 'Hint: it flows into the Gulf of Finland, part of the Baltic Sea.',
              ok: 'Correct! The Neva flows into the Gulf of Finland. More than 300 bridges cross the river and its canals.'
            },
            {
              q: 'What is raised in Saint Petersburg on summer nights?',
              options: ['Bridges', 'Fountains', 'Trams'],
              hint: 'Hint: it is done so that ships can pass along the river.',
              ok: 'Exactly! The drawbridges let ships through. It’s one of the symbols of the white nights.'
            }
          ],
          outro: [
            'Saint Petersburg’s stamp is in your passport! Bravo.',
            'Don’t forget to visit the Hermitage: it holds more than three million exhibits.'
          ],
          after: [
            'Take a look at the Neva — there is always something to paint here. And check the route: how many cities are left?'
          ]
        },
        props: [
          { title: 'The Hermitage', fact: 'The Hermitage is one of the world’s largest museums. Its collection holds over 3 million exhibits, and visitors walk through 365 halls.' },
          { title: 'Moskovsky Station' },
          {}, {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Kira', role: 'artist',
            hello: 'Hi, I’m Kira. I paint Saint Petersburg before the rain washes the colours away.',
            lines: [
              'White nights are when you can’t tell whether it’s evening or morning. Artists love it. So do owls.',
              'Saint Petersburg has more than 300 bridges. Photograph one a day and you’re covered for almost a year.',
              'Rain here isn’t weather — it’s a local resident. It’s always with you.'
            ]
          },
          {
            name: 'Lucas', role: 'tourist from Brazil',
            hello: 'Olá! I’m Lucas, I flew in from Brazil. I thought it would be cold here. I was wrong — it’s very cold.',
            lines: [
              'I thought minus twenty was cold. Then I learned that’s a warm day in Saint Petersburg.',
              'Even the seagulls here look intellectual. They’re probably reading Dostoevsky.',
              'They told me Saint Petersburg is the city of white nights. I came in December. The night was very black.'
            ],
            quest: { item: 'camera lens' }
          }
        ]
      },

      kazan: {
        name: 'Kazan',
        stampLabel: 'KZN',
        tag: 'City of Two Cultures',
        welcome: 'Where Tatar and Russian cultures meet.',
        souvenir: 'Echpochmak keyring',
        npc: {
          name: 'Aigul',
          role: 'kremlin keeper',
          greeting: [
            'İsänmesez! That means “hello” in Tatar. You must be Alice from Hong Kong?',
            'Kazan is a city of two cultures, Tatar and Russian. Answer a couple of questions and you’ll earn a stamp.'
          ],
          questions: [
            {
              q: 'Kazan is the capital of which region?',
              options: ['Tatarstan', 'Buryatia', 'Yakutia'],
              hint: 'Hint: the region is named after the people who live there.',
              ok: 'Correct! Kazan is the capital of the Republic of Tatarstan. People here speak Tatar and Russian.'
            },
            {
              q: 'Which Kazan kremlin is a UNESCO World Heritage Site?',
              options: ['Kazan Kremlin', 'Moscow Kremlin', 'Tula Kremlin'],
              hint: 'Hint: it stands in the very centre of the city and can be seen from afar.',
              ok: 'Yes! The Kazan Kremlin is a World Heritage Site. The Kul Sharif Mosque stands inside it.'
            }
          ],
          outro: [
            'Kazan’s stamp is in your passport! Rähmat — that is, thank you.',
            'Try a local echpochmak — a triangular pie with meat and potatoes.'
          ],
          after: [
            'You already have the stamp. Admire the Kul Sharif Mosque — its minarets rise 58 metres high.'
          ]
        },
        props: [
          { title: 'Kul Sharif Mosque', fact: 'The Kul Sharif Mosque opened in 2005 for Kazan’s 1000th anniversary. Its minarets are 58 metres tall, and up to 6,000 people can pray inside.' },
          { title: 'Kazan Station' },
          {}, {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Timur', role: 'baker',
            hello: 'İsänmesez! I’m Timur, I bake echpochmaks. Want one?',
            lines: [
              'Echpochmak is a triangular pie. The corners make it easier to hold — and make it obvious that it’s an echpochmak.',
              'Chak-chak is a sweet made of dough and honey. One portion and you’re officially a friend of Tatarstan.',
              'Kazan has two official languages, Tatar and Russian. The language of food here is one — delicious.'
            ]
          },
          {
            name: 'Mila', role: 'tourist',
            hello: 'Hi! I’m Mila. I came to see the kremlin. And to eat. Mostly to eat.',
            lines: [
              'You can see Kul Sharif from almost anywhere in the kremlin. I checked — the bakery too.',
              'The Kazan Kremlin is over 1,000 years old. It’s older than many European cities.',
              'I bought a Kul Sharif magnet. Now I have two: one on the fridge, one outside the window.'
            ],
            quest: { item: 'notebook' }
          }
        ]
      },

      ekb: {
        name: 'Yekaterinburg',
        stampLabel: 'EKB',
        tag: 'Where Europe Meets Asia',
        welcome: 'The Urals: gemstones, pine trees and the border of two worlds.',
        souvenir: 'Europe/Asia granite',
        npc: {
          name: 'Ivan',
          role: 'geologist',
          greeting: [
            'Greetings! I’m a geologist. I’ve spent half my life on expeditions in the Urals.',
            'You’re Alice? Robert said you came from Hong Kong. Yekaterinburg stands right on the border of Europe and Asia. Shall we test your knowledge?'
          ],
          questions: [
            {
              q: 'Yekaterinburg stands on the border of which parts of the world?',
              options: ['Europe and Asia', 'Africa and Australia', 'America and Antarctica'],
              hint: 'Hint: both parts of the world are on the same continent — Eurasia.',
              ok: 'Correct! The city lies on both sides of the Europe–Asia border. There is an obelisk nearby.'
            },
            {
              q: 'Which stone made the Urals famous?',
              options: ['Malachite', 'Amber', 'Marble'],
              hint: 'Hint: it is bright green, and its name appears in Bazhov’s fairy tales.',
              ok: 'Exactly! The Urals are a land of gemstones: malachite, emerald, amethyst. No wonder stone boxes were made here.'
            }
          ],
          outro: [
            'Yekaterinburg’s stamp is in your passport! Solid work.',
            'Take a look at the obelisk: one side faces Europe, the other faces Asia.'
          ],
          after: [
            'The Europe–Asia border is waiting. And the route still has a few cities left.'
          ]
        },
        props: [
          { title: 'Europe–Asia Obelisk', fact: 'The Europe–Asia obelisk marks the border between the two parts of the world. One side faces Europe, the other faces Asia.' },
          { title: 'Railway Station' },
          {}, {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Artyom', role: 'student',
            hello: 'Hi! I’m Artyom, I study geology. The Urals are my open-air laboratory.',
            lines: [
              'The Urals are not only mountains but gemstones too. Malachite, emerald and even a meteorite have been found here.',
              'Yekaterinburg stands on the Europe–Asia border. One foot in Europe, one in Asia. Just don’t trip.',
              'In winter it’s minus thirty. That’s not cold — that’s a reason to check whether your phone still works.'
            ]
          },
          {
            name: 'Hanna', role: 'tourist',
            hello: 'Hi! I’m Hanna. I came to take a photo at the Europe–Asia border.',
            lines: [
              'I took a photo at the Europe–Asia border. I’m in the middle, and the two parts of the world are on either side.',
              'Boris Yeltsin was born in Yekaterinburg. The sweets here are delicious too, even if they come from elsewhere.',
              'The Ural mountains are so old that even the stones here are retired pensioners.'
            ],
            quest: { item: 'lucky stone' }
          }
        ]
      },

      nsk: {
        name: 'Novosibirsk',
        stampLabel: 'NSK',
        tag: 'Capital of Siberia',
        welcome: 'The largest city in Siberia, standing on the Ob.',
        souvenir: 'Ballet ticket',
        npc: {
          name: 'Masha',
          role: 'student',
          greeting: [
            'Hi, Alice! Welcome to Novosibirsk — the capital of Siberia.',
            'I study at the university and I adore our opera and ballet theatre. Shall I test your knowledge?'
          ],
          questions: [
            {
              q: 'On which river does Novosibirsk stand?',
              options: ['Ob', 'Yenisei', 'Lena'],
              hint: 'Hint: one of Russia’s greatest rivers, flowing from the Altai to the Arctic Ocean.',
              ok: 'Correct! Novosibirsk grew on the banks of the Ob. The world’s longest metro bridge crosses the river here.'
            },
            {
              q: 'Which Novosibirsk theatre is the largest theatre building in Russia?',
              options: ['Opera and Ballet Theatre', 'Bolshoi Theatre', 'Vakhtangov Theatre'],
              hint: 'Hint: its huge dome can be seen from the other bank of the Ob.',
              ok: 'Yes! The Novosibirsk Opera and Ballet Theatre is the largest theatre building in the country. Its dome is 60 metres across.'
            }
          ],
          outro: [
            'Novosibirsk’s stamp is in your passport! Siberian character.',
            'If you’re here in winter, don’t forget your hat. It can hit minus thirty!'
          ],
          after: [
            'You already have the stamp. Look at the theatre: its dome is bigger than the Bolshoi’s.'
          ]
        },
        props: [
          { title: 'Opera and Ballet Theatre', fact: 'The Novosibirsk Opera and Ballet Theatre is the largest theatre building in Russia. Its dome is 60 metres across.' },
          { title: 'Novosibirsk-Glavny Station' },
          {}, {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Viktor', role: 'taxi driver',
            hello: 'Hey there! I’m Viktor, I drive a taxi around Novosibirsk. Hop in, I’ll tell you how we live.',
            lines: [
              'Novosibirsk is the biggest city in Siberia. Our traffic jams are the biggest too — probably.',
              'In winter it’s minus thirty-five, and that’s still “normal”. When it’s minus forty-five, we put on a second scarf.',
              'We have the world’s longest metro bridge. The train crosses the Ob while passengers pretend not to be scared.'
            ]
          },
          {
            name: 'Dima', role: 'schoolboy',
            hello: 'Hi! I’m Dima. You’re really from Hong Kong? I’m from Novosibirsk!',
            lines: [
              'Our opera and ballet theatre is bigger than the Bolshoi by area. Just don’t tell the Muscovites.',
              'Novosibirsk appeared because of the railway: first a station, then a city.',
              'Our metro bridge is in the Guinness Book of Records. I want to get into a book too — at least a library card.'
            ],
            quest: { item: 'scarf' }
          }
        ]
      },

      vlad: {
        name: 'Vladivostok',
        stampLabel: 'VLD',
        tag: 'Gateway to the Pacific',
        welcome: 'Where the Trans-Siberian ends and the ocean begins.',
        souvenir: 'Pacific seashell',
        npc: {
          name: 'San Sanych',
          role: 'sailor',
          greeting: [
            'Hello, Alice! Vladivostok is Russia’s gateway to the east.',
            'I’m a sailor; I’ve sailed the Sea of Japan. Let’s see how well you know our corner of the country.'
          ],
          questions: [
            {
              q: 'Which ocean washes Vladivostok?',
              options: ['Pacific', 'Arctic', 'Atlantic'],
              hint: 'Hint: it is the largest ocean on the planet.',
              ok: 'Correct! Vladivostok stands on the Sea of Japan, which is part of the Pacific Ocean.'
            },
            {
              q: 'How far is Vladivostok from Moscow along the Trans-Siberian Railway?',
              options: ['9,288 km', '1,888 km', '12,000 km'],
              hint: 'Hint: the journey takes about six days, and the number starts with a nine.',
              ok: 'Exactly! The Trans-Siberian Railway is the longest railway in the world: 9,288 km from Moscow.'
            }
          ],
          outro: [
            'Vladivostok’s stamp is in your passport! Fair winds.',
            'Go and see the Golden Bridge — it connects the shores of the Golden Horn Bay.'
          ],
          after: [
            'You already have the stamp. The sea is roaring and the bridge is glowing — have a good trip!'
          ]
        },
        props: [
          { title: 'Golden Bridge', fact: 'The Golden Bridge across the Golden Horn Bay opened in 2012. It is 1.4 km long, and its pylons rise 226 metres.' },
          { title: 'Lighthouse' },
          { title: 'Vladivostok Station' },
          {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Kostya', role: 'surfer',
            hello: 'Hi! I’m Kostya. I catch waves in the Sea of Japan. Well, I watch them, mostly.',
            lines: [
              'Vladivostok is a city on seven hills. In the morning you walk uphill to work, in the evening downhill. Free cardio.',
              'The sea is cold in winter, but the crabs are delicious. That’s the official Far Eastern diet.',
              'I saw a tourist try to catch a jellyfish. The jellyfish won.'
            ]
          },
          {
            name: 'Yuki', role: 'tourist from Japan',
            hello: 'Konnichiwa! I’m Yuki from Japan. Vladivostok is very close to home.',
            lines: [
              'Tokyo is closer to here than Moscow is. I checked on the map and in the ticket prices.',
              'The Trans-Siberian ends here. 9,288 kilometres — and you’re at the Pacific Ocean.',
              'I thought Vladivostok would be all about cold. It turned out to be about the sea, the hills and very tasty crabs.'
            ],
            quest: { item: 'crab keyring' }
          }
        ]
      },

      sochi: {
        name: 'Sochi',
        stampLabel: 'SCH',
        tag: 'Sea, Mountains, Olympics',
        welcome: 'Subtropics, beaches and Olympic rings.',
        souvenir: 'Olympic pin',
        npc: {
          name: 'Oleg',
          role: 'coach',
          greeting: [
            'Hi, Alice! Welcome to Sochi — a city of sea, mountains and sport.',
            'I coach young swimmers. Shall I check what you know about our city?'
          ],
          questions: [
            {
              q: 'Which sea washes Sochi?',
              options: ['Black Sea', 'Baltic Sea', 'Sea of Okhotsk'],
              hint: 'Hint: the ancient Greeks called it Pontus Euxinus.',
              ok: 'Correct! Sochi stands on the Black Sea coast. You can swim here from May to October.'
            },
            {
              q: 'In which year did Sochi host the Winter Olympics?',
              options: ['2014', '2008', '1998'],
              hint: 'Hint: they were the first Winter Games in Russia’s history.',
              ok: 'Yes! The 2014 Winter Olympics took place in Sochi — the first in Russia’s history.'
            }
          ],
          outro: [
            'Sochi’s stamp is in your passport! Keep it up.',
            'Now go to the Olympic rings — they stand in the Olympic Park.'
          ],
          after: [
            'You already have the stamp. The sea is warm, the mountains are high — relax and look around.'
          ]
        },
        props: [
          { title: 'Olympic Rings', fact: 'Sochi’s Olympic Park hosted the 2014 Games. Figure skating, hockey and speed skating events took place here.' },
          { title: 'Sochi Railway Station' },
          {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Nina', role: 'strawberry seller',
            hello: 'Hi, sunshine! I’m Nina, I sell strawberries. Take some, they’re from Sochi!',
            lines: [
              'Sochi strawberries are sweeter because they can see the sea. Or because there’s so much sun.',
              'We have 300 sunny days a year. The other 65 are when everyone photographs the rain.',
              'In summer it’s plus thirty, in winter people ski in the mountains. One city, two holidays.'
            ]
          },
          {
            name: 'Mark', role: 'tourist',
            hello: 'Hi! I’m Mark. I came for the sea and ended up on an Olympic tour.',
            lines: [
              'The Olympic Park was built for the 2014 Games. Now people roller-skate there and eat ice cream.',
              'In Sochi you can swim in the sea in the morning and ski in the afternoon. Just don’t mix up your boots.',
              'I came for the sea and got an Olympic tour instead. No regrets.'
            ],
            quest: { item: 'pin' }
          }
        ]
      },

      murmansk: {
        name: 'Murmansk',
        stampLabel: 'MRM',
        tag: 'City Above the Arctic Circle',
        welcome: 'The far north: auroras, snow and a great harbour.',
        souvenir: 'Aurora amulet',
        npc: {
          name: 'Egor',
          role: 'Pomor',
          greeting: [
            'Aren’t you cold, Alice? Here, above the Arctic Circle, winter lasts almost half a year.',
            'I’m a Pomor; my family sailed the northern seas for generations. Shall we test your Arctic knowledge?'
          ],
          questions: [
            {
              q: 'What can you see in Murmansk in winter?',
              options: ['The northern lights', 'Sandstorms', 'Tropical rains'],
              hint: 'Hint: a colourful glow in the sky that appears only near the poles.',
              ok: 'Correct! North of the Arctic Circle the sky glows with the northern lights in winter. The best time is September to March.'
            },
            {
              q: 'What is it called when the sun does not set in summer?',
              options: ['Polar day', 'White nights', 'Solar eclipse'],
              hint: 'Hint: in Murmansk it lasts about two months.',
              ok: 'Exactly! In summer Murmansk has the polar day: the sun does not set for almost two months.'
            }
          ],
          outro: [
            'Murmansk’s stamp is in your passport! Welcome to the Arctic.',
            'Go and see the icebreaker Lenin — the world’s first civilian nuclear-powered ship.'
          ],
          after: [
            'You already have the stamp. Look up tonight: you might get lucky with the aurora.'
          ]
        },
        props: [
          { title: 'Icebreaker Lenin', fact: 'The nuclear icebreaker Lenin was the world’s first civilian ship with a nuclear power plant. It now stands in Murmansk as a museum.' },
          { title: 'Lighthouse' },
          { title: 'Murmansk Station' },
          {}, {}, {}, {}, {}
        ],
        visitors: [
          {
            name: 'Alya', role: 'photographer',
            hello: 'Hi! I’m Alya. I hunt the northern lights. So far I’ve only caught good shots.',
            lines: [
              'The northern lights aren’t always green. They can be pink, purple or even “wait, are you really seeing this?”.',
              'To catch the aurora you need a clear night, patience and very warm trousers.',
              'In winter we have the polar night: no sun for 40 days. But in summer it doesn’t set for almost two months.'
            ]
          },
          {
            name: 'Pyotr', role: 'fisherman',
            hello: 'Hey there! I’m Pyotr, a local fisherman. My grandfather fished cod here too.',
            lines: [
              'Murmansk is the largest city above the Arctic Circle. And, perhaps, the most heroic.',
              'Cod here isn’t just fish — it’s a respected member of the family.',
              'If you’re cold, remember: in Murmansk this is just a light breeze.'
            ],
            quest: { item: 'amulet' }
          }
        ]
      }
    }
  };
})();
