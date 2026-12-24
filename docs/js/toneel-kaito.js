// Scenes for js/toneel.js: everyday life played as an epic training story, and speedrun tricks on the pavement.
window.Toneel.add({
  art: {
    'kaito-schoenen': '<svg viewBox="0 0 100 60"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#c9363e" d="M40 4h22v20q24 2 26 18H40z"/><path fill="#9aa3b5" d="M38 40h52v12H38z"/><path fill="#f0525a" d="M10 8h22v20q24 2 26 18H10z"/><path fill="#c3cad8" d="M6 44h56v14H6z"/><path fill="none" d="M20 44v14M34 44v14M48 44v14"/><path fill="#ffd34d" d="M10 16h22v8H10z"/></g></svg>',
    'kaito-kei': '<svg viewBox="0 0 90 70"><path fill="#b4bccb" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M4 67L10 32 30 8 60 4 80 26 87 67z"/><path fill="#d5dbe6" d="M20 32L34 15l18-3-10 16z"/><path fill="none" stroke="#1d1336" stroke-width="4" stroke-linecap="round" d="M60 52l8-8M30 56l6-4"/></svg>',
    'kaito-kei-band': '<svg viewBox="0 0 90 70"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#b4bccb" d="M4 67L10 32 30 8 60 4 80 26 87 67z"/><path fill="#f0525a" d="M12 28L82 24 84 38 8 42z"/><path fill="#fff" d="M38 27l16-1v13l-16 1z"/></g><path fill="none" stroke="#1d1336" stroke-width="4" stroke-linecap="round" d="M60 56l8-6M30 58l6-4"/></svg>',
    'kaito-kei-fles': '<svg viewBox="0 0 116 70"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#b4bccb" d="M4 67L10 32 30 8 60 4 80 26 87 67z"/><path fill="#f0525a" d="M12 28L82 24 84 38 8 42z"/><path fill="#fff" d="M38 27l16-1v13l-16 1z"/><path fill="#5fd0f5" d="M92 32h20v35H92z"/><path fill="#ffd34d" d="M96 20h12v12H96z"/></g></svg>',
    'kaito-band': '<svg viewBox="0 0 80 20"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#f0525a" d="M2 4L78 2v14L2 18z"/><path fill="#fff" d="M32 3h16v14H32z"/></g></svg>',
    'kaito-fles': '<svg viewBox="0 0 24 52"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#5fd0f5" d="M2 16h20v34H2z"/><path fill="#ffd34d" d="M6 2h12v14H6z"/></g></svg>',
    'kaito-finish': '<svg viewBox="0 0 100 180"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#ffd34d" d="M8 4h10v174H8z"/><path fill="#fff" d="M18 10h78v60H18z"/></g><path fill="#1d1336" d="M18 10h20v20H18zM58 10h20v20H58zM38 30h20v20H38zM78 30h18v20H78zM18 50h20v20H18zM58 50h20v20H58z"/><path fill="#f0525a" stroke="#1d1336" stroke-width="4" stroke-linejoin="round" d="M2 164h24v14H2z"/></svg>',
    'kaito-boterham': '<svg viewBox="0 0 90 50"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#e0a254" d="M18 6h54v11H18z"/><path fill="#ffd34d" d="M14 17h62l-8 9H22z"/><path fill="#e0a254" d="M18 26h54v10H18z"/><path fill="#fff" d="M3 36h84L74 48H16z"/></g></svg>',
    'kaito-boterham-hap': '<svg viewBox="0 0 90 50"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#e0a254" d="M18 6h28q-4 6 2 11H18z"/><path fill="#ffd34d" d="M14 17h34q-4 5 0 9H22z"/><path fill="#e0a254" d="M18 26h30q-2 6 6 10H18z"/><path fill="#fff" d="M3 36h84L74 48H16z"/></g></svg>',
    'kaito-boterham-fooi': '<svg viewBox="0 0 90 50"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#e0a254" d="M18 6h28q-4 6 2 11H18z"/><path fill="#ffd34d" d="M14 17h34q-4 5 0 9H22z"/><path fill="#e0a254" d="M18 26h30q-2 6 6 10H18z"/><circle cx="68" cy="25" r="10" fill="#ffe27a"/><path fill="#fff" d="M3 36h84L74 48H16z"/></g></svg>',
    'kaito-munt': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffe27a" stroke="#1d1336" stroke-width="4"/></svg>',
    'kaito-toen-melk': '<svg viewBox="0 0 150 110"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#fff" d="M30 92Q4 90 8 64 0 40 28 34 38 6 68 14 96 0 114 26 146 28 140 58 150 86 118 92 96 108 74 96 50 106 30 92z"/><path fill="#5fd0f5" d="M56 42l10-14h20l10 14v40H56z"/><path fill="#fff" d="M56 52h40v16H56z"/></g></svg>',
    'kaito-toen-sleutels': '<svg viewBox="0 0 150 110"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#fff" d="M30 92Q4 90 8 64 0 40 28 34 38 6 68 14 96 0 114 26 146 28 140 58 150 86 118 92 96 108 74 96 50 106 30 92z"/><path fill="#ffd34d" d="M64 50h48v18h-8v-8h-8v8h-8v-8H64z"/><circle cx="52" cy="55" r="16" fill="#ffd34d"/><circle cx="48" cy="55" r="5" fill="#fff"/></g></svg>',
    'kaito-toen-paraplu': '<svg viewBox="0 0 150 110"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#fff" d="M30 92Q4 90 8 64 0 40 28 34 38 6 68 14 96 0 114 26 146 28 140 58 150 86 118 92 96 108 74 96 50 106 30 92z"/><path fill="none" stroke-linecap="round" d="M75 50v28q0 8 9 6"/><path fill="#f0525a" d="M42 56q4-30 33-32 29 2 33 32-8-8-16 0-8-8-17 0-9-8-17 0-8-8-16 0z"/></g></svg>',
    'kaito-tas': '<svg viewBox="0 0 70 90"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#e0a254" d="M44 4l14 4-8 40H36z"/><path fill="#5fce6e" d="M10 40q-6-26 8-30 14 6 10 30z"/><path fill="#ffd34d" d="M4 34h62l-6 54H10z"/><path fill="#f0525a" d="M9 54h52l-2 14H11z"/></g></svg>',
    'kaito-meloen': '<svg viewBox="0 0 80 74"><ellipse cx="40" cy="38" rx="37" ry="33" fill="#5fce6e" stroke="#1d1336" stroke-width="4"/><path fill="none" stroke="#2c8f4a" stroke-width="7" d="M26 10q-14 28 0 56M54 10q14 28 0 56M40 7v62"/></svg>',
    'kaito-plant': '<svg viewBox="0 0 70 100"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#5fce6e" d="M35 66Q6 56 6 24 30 30 35 66 28 26 38 3 52 28 35 66 42 34 65 28 64 56 35 66z"/><path fill="#ff9d5c" d="M12 66h46l-6 32H18z"/></g></svg>',
    'kaito-cadeau': '<svg viewBox="0 0 60 64"><g stroke="#1d1336" stroke-width="4" stroke-linejoin="round"><path fill="#ff8fc7" d="M30 18Q12 20 14 8 24 0 30 18 36 0 46 8 48 20 30 18z"/><path fill="#5fd0f5" d="M7 32h46v30H7z"/><path fill="#8ae0fa" d="M3 18h54v14H3z"/><path fill="#ff8fc7" d="M25 18h10v44H25z"/></g></svg>',
    'kaito-wafel': '<svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="22" fill="#e0a254" stroke="#1d1336" stroke-width="4"/><path fill="none" stroke="#9c6428" stroke-width="3" d="M15 8v34M25 5v40M35 8v34M8 15h34M5 25h40M8 35h34"/></svg>',
  },

  things: {
    'kaito-schoenen': { art: 'kaito-schoenen', size: 72, name: ['een paar schoenen', 'a pair of shoes'] },
    'kaito-kei': { art: 'kaito-kei-band', size: 80, name: ['een kei met een zweetband', 'a rock in a headband'] },
    'kaito-finish': { art: 'kaito-finish', size: 85, name: ['een finishvlag', 'a finish flag'] },
    'kaito-boterham': { art: 'kaito-boterham-hap', size: 66, name: ['een halve boterham', 'half a sandwich'], rots: 'schimmel' },
  },

  scenes: {
    // One person

    'kaito-loden-schoenen': {
      mix: { duur: [['tien jaar', 'For ten years'], ['sinds groep acht', 'Ever since primary school'], ['sinds dinsdag', 'Ever since Tuesday'], ['een heel kwartier', 'For fifteen whole minutes']] },
      play: [
        { who: 0, walk: 25, speed: 0.4, as: 'stoer' }, { shake: true },
        [0, 'Al {duur} train ik op loden schoenen.', '{duur} I have trained in lead shoes.', 2.6],
        [0, 'Vandaag gaan ze uit.', 'Today they come off.', 1.6],
        { prop: 's', art: 'kaito-schoenen', size: 72, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -90 }, for: 0.4 }, { wait: 0.5 },
        { prop: 's', to: { who: 0, dx: 85 }, for: 0.35, ease: 'fall' }, { shake: true },
        { who: 0, rest: true }, { wait: 0.8 },
        [0, 'Zo licht. Zo snel.', 'So light. So fast.', 1.5],
        { who: 0, walk: 170, speed: 3, as: 'ninja' }, { who: 0, turn: true }, { who: 0, walk: 170, speed: 3, as: 'ninja' }, { who: 0, turn: true },
        { wait: 0.7 },
        [0, [['Zo koud aan mijn voeten.', 'So cold on my feet.'], ['Au. Een steentje.', 'Ow. A pebble.'], ['Er zit een gat in mijn sok.', 'There is a hole in my sock.'], ['Zo nat, die stoep.', 'So wet, this pavement.']], 2],
        { prop: 's', leave: 'kaito-schoenen' },
      ],
    },

    'kaito-staarwedstrijd': {
      play: [
        { prop: 'k', art: 'kaito-kei', size: 80, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -80, leftArm: -70, body: 8 }, for: 0.4 }, { wait: 0.4 },
        { prop: 'k', to: { who: 0, dx: 95 }, for: 0.4, ease: 'fall' }, { shake: true }, { who: 0, rest: true },
        [0, 'Zo, kei. Wie het eerst knippert.', 'Right, rock. First one to blink loses.', 2],
        { who: 0, pose: { body: 28, head: -10 }, for: 0.5 }, { wait: 1.6 },
        { who: 0, tremble: 1 }, { wait: 1.6 }, { who: 0, tremble: 0 },
        { who: 0, rest: true },
        [0, [['Argh! Stofje!', 'Argh! Dust!'], ['Ik knipperde. Eén keer!', 'I blinked. Once!'], ['Nee! Ik moest niezen!', 'No! I had to sneeze!'], ['Weer verloren. Dat is zeven keer.', 'Lost again. That makes seven.']], 1.8],
        { wait: 0.4 },
        [0, [['Je bent sterker geworden.', 'You have grown stronger.'], ['Wat een focus. Wat een rust.', 'Such focus. Such calm.'], ['Je gaf geen krimp.', 'You never even flinched.']], 1.8],
        { prop: 'b', art: 'kaito-band', size: 70, on: 'head', who: 0 }, { wait: 0.3 },
        { prop: 'b', to: { who: 0, dx: 95, up: 34 }, for: 0.6, arc: 50 }, { prop: 'b', gone: true }, { prop: 'k', art: 'kaito-kei-band' },
        [0, 'Draag mijn zweetband met trots.', 'Wear my headband with pride.', 2],
        { who: 0, pose: { body: 35 }, for: 0.5 }, { wait: 0.6 }, { who: 0, rest: true },
        { prop: 'k', leave: 'kaito-kei' },
      ],
    },

    'kaito-recordpoging': {
      mix: { tijd: [['vier minuten twaalf', 'four minutes twelve'], ['elf minuten, met plaspauze', 'eleven minutes, with a toilet break'], ['twee dagen', 'two days'], ['negen minuten, zonder jas', 'nine minutes, no coat']] },
      play: [
        { prop: 'f', art: 'kaito-finish', size: 85, on: 'hand', who: 0 }, { who: 0, walk: 90, speed: 3, as: 'ninja' },
        { who: 0, pose: { rightArm: -100 }, for: 0.2 },
        { prop: 'f', to: { who: 0, dx: 75 }, for: 0.25, ease: 'fall' }, { shake: true },
        [0, 'En... tijd!', 'And... time!', 1.2],
        { who: 0, pose: { body: 40, rightArm: -30, leftArm: -30 }, for: 0.3 }, { wait: 1 }, { who: 0, rest: true },
        [0, 'Van de bank tot hier: {tijd}.', 'From the couch to here: {tijd}.', 2.4],
        { who: 0, do: 'win juichen', for: 1.5 },
        [0, [['Ontbijt overgeslagen. Scheelt enorm.', 'Skipped breakfast. Huge time save.'], ['Op de trap verloor ik drie seconden.', 'Lost three seconds on the stairs.'], ['De kat aaien kostte tijd. Geen spijt.', 'Petting the cat cost time. No regrets.'], ['Door de heg is dus echt korter.', 'Through the hedge really is shorter.']], 2.3],
        { wait: 0.9 },
        { pick: [
          [[0, 'Wat kwam ik hier eigenlijk doen?', 'What did I come here for, actually?', 2]],
          [[0, 'En nu terug. Met de trap omhoog.', 'Now back again. With the stairs going up.', 2]],
          [{ who: 0, do: 'idle rondkijken', for: 1.2 }, [0, 'Is de winkel al open?', 'Is the shop even open yet?', 1.8]],
        ] },
        { prop: 'f', leave: 'kaito-finish' },
      ],
    },

    'kaito-legendarische-boterham': {
      mix: { beleg: [['Met kaas', 'With cheese'], ['Met pindakaas', 'With peanut butter'], ['Met hagelslag', 'With chocolate sprinkles'], ['Met alleen boter', 'With just butter'], ['Met kaas én augurk', 'With cheese and a pickle']] },
      play: [
        { prop: 'b', art: 'kaito-boterham', size: 66, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -90, head: 5 }, for: 0.4 },
        [0, 'De legendarische boterham.', 'The legendary sandwich.', 1.7],
        [0, '{beleg}.', '{beleg}.', 1.3],
        { who: 0, pose: { rightArm: -135, head: 8 }, for: 0.4 }, { prop: 'b', art: 'kaito-boterham-hap' }, { wait: 0.9 },
        { who: 0, pose: { rightArm: -80, leftArm: 25, body: -8 }, for: 0.4 }, { who: 0, tremble: 1 },
        [0, 'Ik voel het... mijn ware kracht!', 'I can feel it... my true power!', 1.9, { shake: true }],
        { shake: true }, { wait: 0.5 }, { who: 0, tremble: 0 }, { wait: 1.2 },
        [0, [['O nee. Ik had gewoon honger.', 'Oh, no. I was just hungry.'], ['Nee. Het was een boertje.', 'No. It was a burp.'], ['Nou ja. Lekker is hij wel.', 'Oh well. It is tasty, though.']], 1.9],
        { who: 0, pose: { body: 25, rightArm: -50 }, for: 0.4 }, { prop: 'b', to: { who: 0, dx: 80 }, for: 0.5 }, { who: 0, rest: true },
        [0, 'De andere helft is voor mijn rivaal.', 'The other half is for my rival.', 2],
        { prop: 'b', leave: 'kaito-boterham' },
      ],
    },

    'kaito-flashback': {
      mix: { ding: [['De melk', 'The milk', 'kaito-toen-melk'], ['Mijn sleutels', 'My keys', 'kaito-toen-sleutels'], ['Mijn paraplu', 'My umbrella', 'kaito-toen-paraplu']] },
      play: [
        { who: 0, walk: 30 }, { wait: 0.4 },
        [0, 'Wacht. Ik voel een flashback.', 'Wait. I feel a flashback coming.', 1.9],
        { who: 0, pose: { head: -14, body: -4 }, for: 0.5 },
        { prop: 'w', art: '{ding}', size: 150, on: 'sky', who: 0, dx: 150, up: 190 }, { wait: 0.6 },
        [0, 'Vanmorgen. Het aanrecht. {ding}.', 'This morning. The kitchen. {ding}.', 2.3],
        [0, 'Ik zei nog: niet vergeten.', 'I even said: do not forget.', 1.9],
        { prop: 'w', fade: 0, for: 0.6 }, { prop: 'w', gone: true }, { who: 0, rest: true }, { wait: 1.1 },
        [0, 'Dat was ik vergeten.', 'I forgot about that.', 1.7],
        { pick: [
          [{ who: 0, turn: true }, { who: 0, walk: 120, speed: 3, as: 'ninja' }, { wait: 0.5 }, { who: 0, turn: true }, [0, 'Nee. Een held gaat niet terug.', 'No. A hero never turns back.', 1.8]],
          [{ who: 0, tremble: 1 }, { wait: 0.8 }, { who: 0, tremble: 0 }, [0, 'Nou ja. Dan zonder.', 'Oh well. I will go without.', 1.7]],
          [{ who: 0, pose: { rightArm: -40, head: 20 }, for: 0.4 }, { wait: 0.6 }, { who: 0, rest: true }, [0, 'O wacht. Zit in mijn jaszak.', 'Oh wait. In my coat pocket.', 1.8], { who: 0, do: 'win juichen', for: 1 }]
        ] },
      ],
    },

    // Two people

    'kaito-eindelijk-gevonden': {
      cast: 2,
      play: [
        { who: 0, pose: { rightArm: -90, body: 8 }, for: 0.2 }, { shake: true },
        [0, 'Jij! Eindelijk vind ik je!', 'You! I have found you at last!', 1.6],
        [1, [['Ik haal alleen even brood.', 'I am just out for bread.'], ['Ik? Ik woon om de hoek.', 'Me? I live round the corner.'], ['Hallo. Kennen wij elkaar?', 'Hello. Have we met?']], 1.7],
        { who: 0, rest: true },
        [0, [['Zeven jaar terug hield jij een deur open.', 'Seven years ago you held a door open.'], ['Jij leende mij ooit een pen. Een goede.', 'You once lent me a pen. A good one.'], ['Ik mocht voor bij de kassa. Met één banaan.', 'You let me go first. With one banana.'], ['Jij raapte ooit mijn handschoen op.', 'You once picked up my glove.']], 2.6],
        [1, 'Dat kan.', 'Could be.', 1.2],
        { who: 0, tremble: 1 }, { wait: 0.7 },
        [0, 'En ik heb je nooit bedankt!', 'And I never said thank you!', 1.8, { shake: true }],
        { who: 0, tremble: 0 }, { who: 0, pose: { body: 45 }, for: 0.3 }, { wait: 1 },
        [1, 'O. Graag gedaan.', 'Oh. You are welcome.', 1.5],
        { who: 0, rest: true }, { wait: 0.5 },
        [0, 'Dan is mijn reis nu voorbij.', 'Then my journey is over.', 1.7],
        { pick: [
          [[1, 'Loop mee. Brood halen.', 'Come along. We need bread.', 1.5], [0, 'Een nieuw avontuur!', 'A new adventure!', 1.4, { do: 'win juichen', for: 1.4 }]],
          [[1, 'Vrienden dan maar?', 'Friends, then?', 1.4], { wait: 0.4 }, { who: 'both', do: 'win floss', for: 1.8 }],
          [[1, 'Tot over zeven jaar dan.', 'See you in seven years, then.', 1.6], [0, 'Ik zal harder trainen!', 'I will train harder!', 1.5, { pose: { rightArm: -160 }, for: 0.3 }]],
        ] },
      ],
    },

    'kaito-laatste-vorm': {
      cast: 2,
      play: [
        [0, 'Dit is niet eens mijn laatste vorm.', 'This is not even my final form.', 2, { pose: { rightArm: -40, leftArm: 30 }, for: 0.4 }],
        [1, [['O. Oké.', 'Oh. Okay.'], ['Doe rustig aan hoor.', 'Take your time.'], ['Moet ik iets vasthouden?', 'Should I hold anything?']], 1.4],
        { who: 0, tremble: 1 }, { shake: true },
        { together: [{ who: 0, scale: 1.3, for: 1.6 }, [0, 'Hnnng... HAAAA!', 'Hnnng... HAAAA!', 1.6]] }, { shake: true },
        { wait: 0.5 },
        [1, [['Je trui zit binnenstebuiten.', 'Your jumper is inside out.'], ['Er zit hagelslag op je kin.', 'You have sprinkles on your chin.'], ['Het prijskaartje zit er nog aan.', 'The price tag is still on.'], ['Je hebt twee verschillende sokken aan.', 'Your socks do not match.'], ['Er plakt een sticker op je rug.', 'There is a sticker on your back.']], 2],
        { who: 0, tremble: 0 }, { who: 0, rest: true }, { wait: 0.9 },
        { who: 0, scale: 0.65, for: 0.9 },
        [0, 'Hoe lang al?', 'Since when?', 1.3],
        [1, 'De hele dag, denk ik. Staat je goed.', 'All day, I think. Suits you.', 2],
        { wait: 0.4 }, { who: 0, scale: 1, for: 0.5 },
        [0, 'Dan is dít mijn laatste vorm.', 'Then this is my final form.', 1.7],
        { who: 0, do: 'win dab', for: 1.2 },
      ],
    },

    'kaito-de-training': {
      cast: 2,
      mix: { ding: [['de tas', 'the bag', 'kaito-tas'], ['de meloen', 'the melon', 'kaito-meloen'], ['de plant', 'the plant', 'kaito-plant']] },
      play: [
        { prop: 'd', art: '{ding}', size: 62, on: 'hand', who: 1 }, { who: 1, pose: { rightArm: -75 }, for: 0.3 },
        [0, 'Meester! Ik ben klaar om te trainen.', 'Master! I am ready to train.', 1.9],
        [1, 'Mooi. Hou eens vast.', 'Good. Hold this.', 1.3],
        { who: 0, pose: { rightArm: -80, leftArm: -75 }, for: 0.3 }, { prop: 'd', to: { who: 0, on: 'hand' }, for: 0.5, arc: 30 }, { who: 1, rest: true },
        [1, 'Voel {ding}. Word {ding}.', 'Feel {ding}. Become {ding}.', 1.9],
        { who: 0, tremble: 1 }, { wait: 1.6 },
        [0, 'Ik voel mijn armen niet meer!', 'I can no longer feel my arms!', 1.6],
        [1, 'Ik de mijne wel weer. Heerlijk.', 'I can feel mine again. Lovely.', 1.8],
        { who: 0, tremble: 0 }, { wait: 0.4 },
        { pick: [
          [[0, 'En wat is de volgende les?', 'And what is the next lesson?', 1.5], [1, 'Derde verdieping, links.', 'Third floor, on the left.', 1.7], [0, 'Hier heb ik voor getraind!', 'This is what I trained for!', 1.6]],
          [[1, 'Je bent er klaar voor.', 'You are ready.', 1.4], [0, 'Voor het toernooi?', 'For the tournament?', 1.4], [1, 'Voor de afwas.', 'For the dishes.', 1.5]],
          [[1, 'Geef maar. Kopje thee?', 'Give it here. Cup of tea?', 1.6], { prop: 'd', to: { who: 1, on: 'hand' }, for: 0.5, arc: 30 }, { who: 1, pose: { rightArm: -75 }, for: 0.2 }, [0, 'De geheime theetechniek!', 'The secret tea technique!', 1.6]],
        ] },
        { wait: 0.4 }, { prop: 'd', fade: 0, for: 0.4 }, { prop: 'd', gone: true }, { who: 'both', rest: true },
      ],
    },

    'kaito-gesprek-overslaan': {
      cast: 2,
      mix: { ding: [['een cadeautje', 'a present', 'kaito-cadeau'], ['een stroopwafel', 'a syrup waffle', 'kaito-wafel'], ['een plantje', 'a little plant', 'kaito-plant']] },
      play: [
        [1, 'Hé, goeiedag! Wat een mooie...', 'Oh, hello there! What a lovely...', 1.3],
        { who: 0, pose: { rightArm: -80 }, for: 0.1 }, { who: 0, pose: { rightArm: -60 }, for: 0.1 }, { who: 0, pose: { rightArm: -80 }, for: 0.1 }, { who: 0, pose: { rightArm: -60 }, for: 0.1 },
        [0, 'Ja ja goed jij ook doei.', 'Yes yes good you too bye.', 1.2, { pose: { rightArm: -80 }, for: 0.1 }],
        [1, 'Wat doe je met je duim?', 'What are you doing with your thumb?', 1.5],
        [0, 'Gesprek wegklikken. Scheelt tijd.', 'Skipping the dialogue. Saves time.', 1.9],
        { who: 0, rest: true },
        [1, 'O. Ik had {ding} voor je.', 'Oh. I had {ding} for you.', 1.8],
        { wait: 1.1 },
        [0, 'Mag ik opnieuw beginnen?', 'Can I restart?', 1.4],
        { who: 0, turn: true }, { who: 0, walk: 70, speed: 2 }, { who: 0, turn: true }, { wait: 0.3 }, { who: 0, walk: 70, as: 'stoer' },
        [0, 'Goeiedag! Vertel me alles.', 'Hello there! Tell me everything.', 1.6],
        { prop: 'd', art: '{ding}', size: 46, on: 'hand', who: 1 }, { who: 1, pose: { rightArm: -80 }, for: 0.3 }, { who: 0, pose: { rightArm: -75 }, for: 0.2 },
        { prop: 'd', to: { who: 0, on: 'hand' }, for: 0.5, arc: 40 }, { who: 1, rest: true },
        { pick: [
          [[1, 'Nou. Het begon bij mijn geboorte.', 'Well. It began when I was born.', 1.9], [0, 'Prachtig. Ga door.', 'Beautiful. Go on.', 1.4]],
          [[1, 'Er hoort nog een zijmissie bij.', 'It comes with a side quest.', 1.6], [0, 'Ik doe ze allemaal.', 'I will do every single one.', 1.4]],
          [[1, 'Dat was alles, eigenlijk.', 'That was it, really.', 1.5], [0, 'Beste gesprek ooit.', 'Best dialogue ever.', 1.5]],
        ] },
        { wait: 0.4 }, { prop: 'd', fade: 0, for: 0.4 }, { prop: 'd', gone: true }, { who: 'both', rest: true },
      ],
    },

    // Somebody finds it later

    'kaito-zie-schoenen': {
      sees: 'kaito-schoenen',
      play: [
        [0, [['Gratis schoenen! Precies mijn maat.', 'Free shoes! Exactly my size.'], ['Wie laat zulke mooie schoenen staan?', 'Who leaves such nice shoes behind?']], 2],
        { who: 0, walk: 15 }, { who: 0, pose: { body: 40, rightArm: -55, leftArm: -50 }, for: 0.4 },
        { who: 0, tremble: 1 }, { prop: 'it', turn: -5, for: 0.4 }, { wait: 0.7 }, { prop: 'it', turn: 0, for: 0.1 }, { shake: true }, { who: 0, tremble: 0 },
        [0, 'Er zit geen beweging in.', 'They will not budge.', 1.6],
        { who: 0, rest: true }, { wait: 0.8 },
        { pick: [
          [{ who: 0, walk: -45, speed: 2 }, [0, 'O! Er staat al iemand in.', 'Oh! Someone is already in them.', 1.8], { who: 0, pose: { body: 30 }, for: 0.4 }, [0, 'Pardon. Ik zag u niet.', 'Pardon me. I did not see you.', 1.8], { who: 0, rest: true }],
          [{ who: 0, pose: { body: 32, rightArm: -70, leftArm: -65 }, for: 0.3 }, { who: 0, tremble: 1 }, { prop: 'it', to: { dx: 105 }, for: 2 }, { who: 0, tremble: 0 }, { who: 0, rest: true }, [0, 'Een stukje! Morgen weer een stukje.', 'A little bit! Same again tomorrow.', 2], { who: 0, do: 'win juichen', for: 1 }],
          [[0, 'Vastgegroeid. Nog niet rijp.', 'Rooted. So they are not ripe yet.', 2], { wait: 0.4 }, [0, 'Volgende week pluk ik ze.', 'I will pick them next week.', 1.8]],
        ] },
      ],
    },

    'kaito-zie-kei': {
      sees: 'kaito-kei',
      play: [
        { who: 0, pose: { body: 18, head: 8 }, for: 0.4 }, { wait: 0.6 },
        [0, 'Een kei met een zweetband.', 'A rock in a headband.', 1.6], { who: 0, rest: true },
        [0, [['Die is aan het hardlopen!', 'It is out for a run!'], ['Die is midden in een work-out!', 'It is in the middle of a workout!'], ['Die doet mee aan de marathon!', 'It is running the marathon!']], 1.7],
        [0, [['Kom op! Nog één rondje!', 'Come on! One more lap!'], ['Mooi tempo! Blijven ademen!', 'Nice pace! Keep breathing!'], ['Je kan het! Je bent bijna los!', 'You can do it! Dig deep!']], 1.8, { do: 'win juichen', for: 1.8 }],
        { who: 0, rest: true }, { wait: 1.4 },
        { pick: [
          [[0, 'Een klein zetje dan.', 'A little push, then.', 1.3], { who: 0, pose: { body: 30, rightArm: -65, leftArm: -60 }, for: 0.3 }, { prop: 'it', to: { dx: 135 }, for: 0.9 }, { who: 0, rest: true }, [0, 'Persoonlijk record!', 'Personal best!', 1.4, { jump: 50, for: 0.6 }]],
          [{ prop: 'f', art: 'kaito-fles', size: 20, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -75 }, for: 0.4 }, { prop: 'f', to: { dx: 135 }, for: 0.6, arc: 30 }, { prop: 'f', gone: true }, { prop: 'it', art: 'kaito-kei-fles' }, { who: 0, rest: true }, [0, 'Goed blijven drinken, kampioen.', 'Stay hydrated, champ.', 1.9]],
          [[0, 'Zegt niks. Helemaal in de zone.', 'Not a word. Totally in the zone.', 1.9], { who: 0, walk: -35, speed: 0.6 }, [0, 'Ik stoor niet verder.', 'I will leave you to it.', 1.6]],
        ] },
      ],
    },

    'kaito-zie-finish': {
      sees: 'kaito-finish',
      play: [
        [0, 'Een finish?', 'A finish line?', 1.3], { who: 0, do: 'idle rondkijken', for: 1.4 },
        [0, [['Deed ik mee dan?', 'Was I in a race?'], ['En er is niemand voor me.', 'And nobody is ahead of me.'], ['Daarom was ik zo moe.', 'So that is why I was tired.']], 1.7],
        { wait: 0.5 }, { who: 0, walk: 130, speed: 0.6, as: 'stoer' },
        [0, 'Gewonnen!', 'I won!', 1.5, { do: 'win juichen', for: 1.5 }], { who: 0, rest: true },
        [0, [['Ik dank mijn moeder. En mijn linkerknie.', 'I thank my mum. And my left knee.'], ['Eén tip: gewoon naar de winkel lopen.', 'My secret: just walk to the shop.'], ['Ik deed het voor de sport. Welke sport?', 'I did it for the sport. Which sport?'], ['Tweede worden is ook knap, jongens.', 'Second place is great too, everyone.']], 2.4],
        { wait: 0.4 },
        { pick: [
          [[0, 'Voor de volgende iets verder.', 'A bit further for the next one.', 1.7], { prop: 'it', to: { dx: 95 }, for: 0.8, arc: 40 }, { shake: true }, { wait: 0.4 }],
          [{ who: 0, pose: { rightArm: -90 }, for: 0.3 }, { prop: 'it', to: { on: 'hand' }, for: 0.6 }, [0, 'Deze komt boven de bank.', 'This goes above the couch.', 1.8], { prop: 'it', fade: 0, for: 0.4 }, { prop: 'it', gone: true }, { who: 0, rest: true }],
          [[0, 'Nu mag ik gaan zitten.', 'Now I get to sit down.', 1.6], { who: 0, do: 'death omvallen', for: 1 }, { wait: 1 }, { who: 0, rest: true }],
        ] },
      ],
    },

    'kaito-zie-boterham': {
      sees: 'kaito-boterham',
      play: [
        [0, 'Een bordje op straat. Een terras!', 'A plate outside. It must be a café!', 1.9],
        { who: 0, do: 'idle rondkijken', for: 1.2 },
        [0, 'Ober?', 'Waiter?', 1.2, { pose: { rightArm: -165 }, for: 0.3 }],
        { wait: 1.3 }, { who: 0, rest: true }, { who: 0, do: 'idle ongeduldig', for: 1.4 },
        [0, [['Druk vandaag, zeker.', 'Busy day, I suppose.'], ['Kleine zaak. Wel gezellig.', 'Tiny place. Cosy, though.'], ['Geen tafels. Heel modern.', 'No tables. Very modern.'], ['Iemand at de helft. Goed teken.', 'Someone ate half. Good sign.']], 1.8],
        { pick: [
          [{ prop: 'm', art: 'kaito-munt', size: 18, on: 'hand', who: 0 }, { who: 0, pose: { rightArm: -80 }, for: 0.3 }, { prop: 'm', to: { dx: 105, up: 12 }, for: 0.5, arc: 60, spin: 360 }, { prop: 'm', gone: true }, { prop: 'it', art: 'kaito-boterham-fooi' }, { who: 0, rest: true }, [0, 'Hou het wisselgeld maar.', 'Keep the change.', 1.7]],
          [[0, 'Ik reserveer wel voor morgen.', 'I will book for tomorrow.', 1.8], { wait: 0.4 }, [0, 'Tafel voor één. Bij het raam.', 'Table for one. By the window.', 1.8]],
          [{ who: 0, pose: { body: 25, rightArm: -60 }, for: 0.3 }, { prop: 'it', to: { on: 'hand' }, for: 0.5 }, { who: 0, pose: { rightArm: -90, body: 0 }, for: 0.3 }, [0, 'Ik breng het wel terug naar de keuken.', 'I will take it back to the kitchen.', 2.1], { prop: 'it', fade: 0, for: 0.4 }, { prop: 'it', gone: true }, { who: 0, rest: true }],
        ] },
      ],
    },

    'kaito-zie-uitdager': {
      sees: '*',
      play: [
        { who: 0, jump: 35, walk: -20, for: 0.4 }, { shake: true },
        [0, 'Een uitdager verschijnt: {it}!', 'A challenger appears: {it}!', 2.1, { pose: { body: 12, rightArm: -75, leftArm: -40 }, for: 0.3 }],
        { wait: 0.9 },
        [0, [['Jij mag eerst.', 'You go first.'], ['Jouw beurt.', 'Your turn.'], ['Na jou. Ik ben beleefd.', 'After you. I have manners.']], 1.4], { wait: 1.5 },
        { pick: [
          [[0, 'Niks? Dan kies ik: praten.', 'Nothing? Then I choose: talk.', 1.8], { who: 0, rest: true }, [0, 'Hoi.', 'Hi.', 1], { wait: 1.2 }, [0, 'Niemand boos. Ik win.', 'Nobody is upset. I win.', 1.7, { do: 'win juichen', for: 1.5 }]],
          [[0, 'Dan kies ik: vluchten!', 'Then I choose: run away!', 1.4], { who: 0, turn: true }, { who: 0, walk: 150, speed: 3, as: 'ninja' }, [0, 'Ontsnapt!', 'Got away!', 1.2], { wait: 0.9 }, { who: 0, turn: true }, [0, 'Alleen moet ik wel die kant op.', 'Except I need to go that way.', 1.9]],
          [[0, 'Dan kies ik: een compliment.', 'Then I choose: a compliment.', 1.7], { who: 0, rest: true }, [0, 'Mooi plekje heb je hier.', 'Nice spot you have here.', 1.7], { wait: 1 }, [0, 'We zijn nu vrienden.', 'We are friends now.', 1.7]],
          [{ who: 0, rest: true }, [0, 'Wat een geduld. Een echte meester.', 'Such patience. A true master.', 1.9], { who: 0, pose: { body: 45 }, for: 0.5 }, { wait: 0.9 }, { who: 0, rest: true }, [0, 'Ik ga nog wat oefenen.', 'I will go and practise some more.', 1.7]],
        ] },
      ],
    },
  },
});
