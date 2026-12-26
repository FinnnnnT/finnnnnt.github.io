export interface Project {
  id: string
  title: string
  year: string
  category: string
  type: 'Games' | 'Objects' | 'Interactive' | 'Art'
  role: string
  tools: string[]
  teaser: string
  intro: string
  sections: { heading: string; body: string }[]
  links: { label: string; href: string }[]
}

export const projects: Project[] = [
  {
    id: 'liftwell',
    title: 'Liftwell',
    year: '2025',
    category: 'Psychological horror',
    type: 'Games',
    role: 'Solo designer & developer',
    tools: ['Unreal Engine 5', 'Blueprints', 'Sequencer', 'Niagara'],
    teaser: 'An elevator takes you through memories you chose to erase.',
    intro:
      'You came back to your old apartment for a box. Now the elevator is taking you down through memories you agreed to erase.',
    sections: [
      {
        heading: 'A building you can remember',
        body: 'I built my first Unreal game around the simple act of stepping into an elevator. Each trip takes you further from the familiar clutter of home, through an empty office and into a corridor where photographs begin to fill the walls.',
      },
      {
        heading: 'The things you stop for',
        body: 'A child’s homework, a family photograph and a resident’s file tell different versions of the same life. I built a shared Blueprint for inspecting objects so that following a clue feels the same in every room.',
      },
      {
        heading: 'Four ways out',
        body: 'The elevator always goes down, but the story branches. Finding a key in the office or choosing to embrace someone in the corridor changes the options waiting at the final terminal. I staged four ending sequences in Sequencer.',
      },
    ],
    links: [
      { label: 'Get the Windows build', href: 'https://finntang2004.itch.io/liftwell' },
      { label: 'Watch gameplay', href: 'https://www.youtube.com/watch?v=hBURfXsYaEM' },
    ],
  },
  {
    id: 'zhulong',
    title: 'Zhulong',
    year: '2025',
    category: 'Creature & boss design',
    type: 'Art',
    role: 'Creature designer & technical artist',
    tools: [
      'ZBrush',
      'Maya',
      'TopoGun',
      'Marmoset Toolbag',
      'Substance Painter',
      'XGen',
      'Unreal Engine 5',
    ],
    teaser: 'A god who once brought daylight has lost both eyes.',
    intro:
      'The Torch Dragon once opened its eyes to bring daylight. In my boss encounter concept, the god has lost both eyes.',
    sections: [
      {
        heading: 'A god in decline',
        body: 'I started with the deity in the Chinese Classic of Mountains and Seas. I kept the long, serpentine outline, then worked a human face into the brow and gave the claws the shape of hands. Exposed ribs break the curve of the spine.',
      },
      {
        heading: 'A fight in four seasons',
        body: 'I designed a second phase around the last of Zhulong’s power over time. At half health the dragon stops time, then pulls the arena through a year of change. Spring vines trap the player, summer sets the sea alight, autumn brings storms and winter drives ice through the waves.',
      },
      {
        heading: 'From sculpt to silhouette',
        body: 'I rebuilt the dense ZBrush sculpt as a lighter mesh, baked the surface detail and rigged the body in Maya. In Unreal, I used the tiny boats beneath the dragon to give its bowed neck a sense of scale.',
      },
    ],
    links: [{ label: 'Watch the creature film', href: 'https://www.youtube.com/watch?v=jxPHlaBWLx0' }],
  },
  {
    id: 'realityeater',
    title: 'REALITYEATER',
    year: '2025',
    category: 'AI virtual pet',
    type: 'Interactive',
    role: 'Game designer & full-stack developer',
    tools: ['React', 'Three.js', 'Django', 'LangChain'],
    teaser: 'Feed a pixel pet through your webcam.',
    intro:
      'Choose a pixel fox, dog or snake. Feed it by holding something up to your webcam, then see what it has to say about your offering.',
    sections: [
      {
        heading: 'Who’s looking after whom?',
        body: 'I asked 42 people about digital companionship. More than half described existing pets as cute but empty. I wanted to see what would happen if a pet could notice something about the person on the other side of the screen.',
      },
      {
        heading: 'A face is a clue',
        body: 'I treated facial expressions as ambiguous cues for the character. A visual cue, a typed message and the pet’s recent history all shape its next line of dialogue. Its posture and movement give you another way to read the response.',
      },
      {
        heading: 'Three controls',
        body: 'Across four prototypes I separated camera input, conversation and pet behavior into independent modules. The interface came down to Feed, Talk and Hint, with a small pixel animal at the center of a green terminal.',
      },
    ],
    links: [
      { label: 'Try the prototype', href: 'https://pet.plusdoit.com/' },
      { label: 'Watch the demo', href: 'https://www.youtube.com/watch?v=SlbFY9K3Slk' },
    ],
  },
  {
    id: 'monolith',
    title: 'The Drowned Monolith',
    year: '2025',
    category: 'Environment design',
    type: 'Games',
    role: 'Environment designer & level artist',
    tools: ['Unreal Engine 5', 'Rhino 8', 'Grasshopper', 'Photoshop'],
    teaser: 'A flooded tomb shaped by Conway’s Game of Life.',
    intro:
      'A tomb rises out of a flooded ravine. Its stonework takes a cue from the way cells grow and die in Conway’s Game of Life.',
    sections: [
      {
        heading: 'A rule for the ruin',
        body: 'I used Grasshopper to generate an interlocking lattice in Rhino. Changing the angles and spacing gave me several versions of a monument that looks as if it grew upward in fits and starts.',
      },
      {
        heading: 'Finding the tomb',
        body: 'I built the approach in Unreal, keeping the camera low to the water. A strip of sky catches the upper edges of the lattice while the base disappears into darker stone, moss and reflections.',
      },
    ],
    links: [
      { label: 'Watch the environment film', href: 'https://www.youtube.com/watch?v=hqiESOiOgnM' },
    ],
  },
  {
    id: 'tinyescape',
    title: 'Tiny Escape',
    year: '2026',
    category: 'First-person horror',
    type: 'Games',
    role: 'All game art & sound effects',
    tools: ['Unreal Engine 5.8'],
    teaser: 'Five days to build a moonlit escape in Unreal Engine.',
    intro:
      'A moonlit path, a narrow beam of light and five days to make a first-person horror game at Duke GDDI.',
    sections: [
      {
        heading: 'From whitebox to moonlight',
        body: 'I took the game from the first whitebox to the final art in five days. I made every asset, including the skybox that puts a bright moon just above the tree line.',
      },
      {
        heading: 'What the flashlight misses',
        body: 'I also made the sound effects. In first person, the flashlight gives you a small patch of ground to look at. The sound has the rest of the forest to work with.',
      },
    ],
    links: [{ label: 'Watch gameplay', href: 'https://www.youtube.com/watch?v=bOls1XBLLjY' }],
  },
  {
    id: 'tidebound',
    title: 'Tide Bound',
    year: '2025',
    category: 'Tabletop strategy',
    type: 'Games',
    role: 'Systems, interaction & visual design',
    tools: ['Figma', 'Illustrator', 'Laser cutting', 'JavaScript'],
    teaser: 'Up to six players decide the future of one coastline.',
    intro:
      'Four to six players share one stretch of coastline. Can a fisher, a scientist and a business owner agree on what to build there over the next ten years?',
    sections: [
      {
        heading: 'A local question',
        body: 'On a visit to a Rhode Island marine research center, I saw a sensor designed to track whales. It made me think about how many different people have a stake in the same water. Jin Gu and I made a game set in a fictional city modeled on Providence.',
      },
      {
        heading: 'One decision a year',
        body: 'I designed the map, building tokens and companion interface. Players debate a policy at the table and place the consequences on the map. A tablet tracks industry and ecology across ten rounds, making the impact of an early harbor vote visible years later.',
      },
      {
        heading: 'Less reading, more debate',
        body: 'In playtests, people struggled to tell event types apart. Across six card layouts we shortened the summaries, gave each event type a distinct color and cut cards from slower rounds. Jin led card content and production.',
      },
    ],
    links: [
      { label: 'Open companion app', href: 'https://ocean-board-game.vercel.app/' },
      { label: 'Watch how to play', href: 'https://www.youtube.com/watch?v=liMMEkX0Dlg' },
    ],
  },
  {
    id: 'pleaseactnormal',
    title: 'Please Act Normal',
    year: 'In production',
    category: 'Narrative horror',
    type: 'Games',
    role: 'Creative Director & Art Lead',
    tools: [],
    teaser: 'I lead a team of nine on this horror game at Duke.',
    intro:
      'I’m leading a nine-person team at Duke GDDI on an 18-month, first-person narrative horror game.',
    sections: [
      {
        heading: 'Creative direction',
        body: 'Please Act Normal is our graduate capstone at Duke. As creative director and art lead, I’m responsible for the direction of the game and its visual identity.',
      },
      { heading: 'Release plans', body: 'We’re in production and plan to release the game on Steam.' },
    ],
    links: [],
  },
  {
    id: 'nasa',
    title: 'NASA HERC Wheel',
    year: '2025',
    category: 'Design engineering',
    type: 'Objects',
    role: 'Design engineering & fabrication',
    tools: ['3D printing', 'Carbon fiber layup', 'Vacuum forming', 'Metal machining'],
    teaser: 'Building a carbon fiber wheel in a mold too small to hold it.',
    intro:
      'How do you make a rover wheel when the whole wheel won’t fit in your mold? Tiancheng Feng and I took on the problem for NASA’s Human Exploration Rover Challenge.',
    sections: [
      {
        heading: 'Start with one spoke',
        body: 'We split the wheel into parts we could lay up by hand on small 3D-printed molds. A raised spine stiffens each carbon fiber spoke. The shape releases from a single mold, so we could make the same part again and again.',
      },
      {
        heading: 'A lighter tread',
        body: 'Over three iterations we opened up the center of the tread, leaving ribs to carry the load. The final continuous tread measures 96 inches around and weighs under 450 grams. We bonded the wheel components with resin.',
      },
    ],
    links: [],
  },
  {
    id: 'shmupformer',
    title: 'Shmupformer',
    year: '2025',
    category: 'Bullet hell platformer',
    type: 'Games',
    role: 'Gameplay design, balancing & UI',
    tools: ['GameMaker Studio', 'GML', 'Aseprite'],
    teaser: 'Dodge bullets in flight. Land to recover.',
    intro:
      'Take flight to weave between bullets. Drop out of the air to recover stamina. The dangerous part is deciding when to let go.',
    sections: [
      {
        heading: 'Aim one way, dodge another',
        body: 'I worked with Yingjie Yu and Zhiwei Huang on a playable slice of the game. Our early build only let you fire left or right. Giving players full-circle aim and a direction lock meant they could dodge an attack while keeping a shot lined up.',
      },
      {
        heading: 'What we cut',
        body: 'Stomps and dropkicks committed players to a path just when they needed to dodge. We cut both. We also removed instant death at maximum Overload and used the meter to scale attacks, rewarding players who learn a boss’s openings.',
      },
    ],
    links: [{ label: 'Watch gameplay', href: 'https://finntang.github.io/CSP.mp4' }],
  },
  {
    id: 'familyboard',
    title: 'FamilyBoard',
    year: '2024–2026',
    category: 'Product design',
    type: 'Interactive',
    role: 'Research, UI design & development',
    tools: ['Figma', 'HTML', 'CSS', 'JavaScript'],
    teaser: 'A shared space for my mom in Ningbo and me in Providence.',
    intro:
      'When I wake up in Providence, my mom is getting ready for bed in Ningbo. I designed FamilyBoard so we can share the small things that would otherwise have to wait for a call.',
    sections: [
      {
        heading: 'Two clocks',
        body: 'I interviewed my mom about what she wanted to know when we were apart. I put our local times and weather side by side, so we could each see what kind of day the other was having before sending a message.',
      },
      {
        heading: 'From two boards to one conversation',
        body: 'The first prototype paired two message boards with a space to draw. Over four weeks I added shared photos, a reading list with progress updates and a place to save wishes. In the redesign, messages and drawings share one conversation. Switch between Finn and Mom to try both sides in English or Chinese. The demo saves changes in this browser only.',
      },
    ],
    links: [
      { label: 'Try FamilyBoard', href: 'familyboard/index.html' },
      { label: 'Original site', href: 'https://finntang.github.io/FamilyBorad-Finn-Mom/' },
      { label: 'Original demo', href: 'https://finntang.github.io/Finnmom.mp4' },
    ],
  },
  {
    id: 'fate',
    title: 'FateRISD: Final Bubble',
    year: '2025',
    category: 'Visual novel',
    type: 'Games',
    role: 'Game direction & UI design',
    tools: ['Ren’Py', 'Clip Studio Paint', 'Photoshop', 'Git'],
    teaser: 'Choose which of your art school classmates survive.',
    intro:
      'Fourteen characters fight a Holy Grail War across art school. In this campus parody, your dialogue choices decide which classmates survive.',
    sections: [
      {
        heading: 'Casting the campus',
        body: 'For the 2025 Global Game Jam, our team recast people we knew at RISD as Masters and Servants. A familiar studio becomes a battlefield and an ordinary classmate gets a spectacular attack.',
      },
      {
        heading: 'A branching story in 48 hours',
        body: 'I directed the game and designed the interface for conversations, battles and branching decisions. Hui Tu wrote the script and Liu Hanyu created the illustrations with Midjourney. We built the browser version in Ren’Py.',
      },
    ],
    links: [{ label: 'Play in browser', href: 'https://finntang2004.itch.io/faterisdfinal' }],
  },
  {
    id: 'float',
    title: 'Float',
    year: '2025',
    category: 'Wood sculpture',
    type: 'Objects',
    role: 'Design & fabrication',
    tools: ['Lathe', 'Bent lamination', 'Cherry wood', 'Three-ply laminate'],
    teaser: 'A cherrywood bowl that seems to hover.',
    intro:
      'A shallow cherry bowl seems to hover above the table. There’s room for a second layer of fruit underneath.',
    sections: [
      {
        heading: 'A repair in the grain',
        body: 'I turned the bowl from a solid block of cherry. The screws holding the block to the lathe pierced the shallow dish, so I mixed sawdust with glue and patched the holes before finishing the wood.',
      },
      {
        heading: 'Under the rim',
        body: 'I bent thin layers of wood under heat and pressure to make a cradle that follows the bowl’s curve. Beneath it, pale wooden legs spread across the table, leaving a gap in the middle.',
      },
    ],
    links: [],
  },
  {
    id: 'birdhouse',
    title: 'Dice Birdhouse',
    year: '2024',
    category: 'Speculative design',
    type: 'Objects',
    role: 'Research, design & fabrication',
    tools: ['Foam core', 'Illustrator', 'Laser cutting', 'Wood'],
    teaser: 'Turn the cube to change where the birds come in.',
    intro:
      'The dots on a die become windows and entrances for birds. Turn the cube and a different set of openings faces the world.',
    sections: [
      {
        heading: 'Six possible fronts',
        body: 'I began by observing how birds look for cover and a way out. Sketch models let me compare how much light, visibility and shelter a single opening offered next to a group of smaller ones.',
      },
      {
        heading: 'Inside the cube',
        body: 'I laser-cut wooden panels and added partitions behind the patterned faces. Taking off a panel reveals how the openings line up with the interior shelves. The modules can stand alone or stack into a cluster.',
      },
    ],
    links: [],
  },
  {
    id: 'venom',
    title: 'Venom Pulse',
    year: '2025',
    category: 'Toy design',
    type: 'Objects',
    role: 'Concept, 3D modeling & rendering',
    tools: ['Rhino 8', 'KeyShot', 'Photoshop'],
    teaser: 'Follow the venom through a toy blaster.',
    intro:
      'A collectible toy blaster with a translucent reservoir and bright tubing. You can trace the imaginary venom through the body.',
    sections: [
      {
        heading: 'Drawing the circuit',
        body: 'I modeled the body in Rhino around a pair of rounded canisters. An angular grip and a circular opening in the shell break up the silhouette, leaving space for the tubing to loop back into view.',
      },
      {
        heading: 'Testing the finish',
        body: 'I paired matte black with violet plastic and metallic green details inspired by bioluminescence. Rendering the same model under bright studio light and in a dark setting helped me judge which internal parts stayed visible through the shell.',
      },
    ],
    links: [],
  },
  {
    id: 'gate',
    title: 'The Gate Opener',
    year: '2024',
    category: 'Manga & illustration',
    type: 'Art',
    role: 'Writer & illustrator',
    tools: ['Dip pen', 'Ink', 'Screentone paper'],
    teaser: 'A horror manga I drew in one week in Kyoto.',
    intro:
      'A father offers his three children to summon a demon. I drew this short horror manga by hand during a week at Kyoto Seika University.',
    sections: [
      {
        heading: 'The family photograph',
        body: 'I drew the children sitting together at a table, then repeated the composition in a photograph in their father’s hand. A page can hold both moments at once, leaving the reader to make the connection.',
      },
      {
        heading: 'Ink and timing',
        body: 'I used a dip pen for the linework and applied screentone by hand. As the ritual unfolds, the narrow panels give way to a full spread. The sudden change of scale is my nod to the horror in Tatsuki Fujimoto’s Chainsaw Man.',
      },
    ],
    links: [],
  },
]
