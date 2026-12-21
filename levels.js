/* Wickbloom — hand-crafted levels
   Cells: '#' basalt wall | '.' empty | '/' '\' mirror (initial) | '*' prism
   sources: {x, y, dir:'N'|'E'|'S'|'W', color:'R'|'G'|'B'|'RG'...}
   buds:    {x, y, need:'R'|'G'|'B'|'RG'|'GB'|'RB'|'RGB'}                     */
(function (root) {
  const LEVELS = [
    /* ---------------- Chapter 1 · Dusk ---------------- */
    {
      id: 1, ch: 1, name: 'First Light',
      hint: 'Click a mirror to turn it. Guide the red lantern light to the bud.',
      rows: [
        '#########',
        '#.......#',
        '#.......#',
        '#....\\..#',
        '#.......#',
        '#.......#',
        '#########'
      ],
      sources: [{ x: 1, y: 3, dir: 'E', color: 'R' }],
      buds: [{ x: 5, y: 1, need: 'R' }]
    },
    {
      id: 2, ch: 1, name: 'The Long Turn',
      hint: 'One mirror can only bend the light once. Follow the beam.',
      rows: [
        '##########',
        '#........#',
        '#..\\.....#',
        '#........#',
        '#........#',
        '#........#',
        '#..\\.....#',
        '##########'
      ],
      sources: [{ x: 1, y: 6, dir: 'E', color: 'R' }],
      buds: [{ x: 7, y: 2, need: 'R' }]
    },
    {
      id: 3, ch: 1, name: 'Stone Corner',
      hint: 'Basalt walls block light. Route around them.',
      rows: [
        '###########',
        '#.....#...#',
        '#.....#...#',
        '#..\\...\\..#',
        '#.........#',
        '#.........#',
        '#..\\......#',
        '###########'
      ],
      sources: [{ x: 1, y: 6, dir: 'E', color: 'R' }],
      buds: [{ x: 7, y: 1, need: 'R' }]
    },
    {
      id: 4, ch: 1, name: 'Two Windows',
      hint: 'Two lanterns, two buds. Each light has its own colour.',
      rows: [
        '###########',
        '#...../...#',
        '#..\\......#',
        '#.........#',
        '#.........#',
        '#..\\......#',
        '###########'
      ],
      sources: [{ x: 1, y: 1, dir: 'E', color: 'B' }, { x: 1, y: 5, dir: 'E', color: 'R' }],
      buds: [{ x: 7, y: 2, need: 'R' }, { x: 6, y: 4, need: 'B' }]
    },
    {
      id: 5, ch: 1, name: 'Crossroads',
      hint: 'A bud that receives red AND green light turns golden yellow.',
      rows: [
        '###########',
        '#.........#',
        '#.........#',
        '#.........#',
        '#..\\....\\.#',
        '#.........#',
        '#..\\......#',
        '#.........#',
        '###########'
      ],
      sources: [{ x: 1, y: 6, dir: 'E', color: 'R' }, { x: 8, y: 1, dir: 'S', color: 'G' }],
      buds: [{ x: 5, y: 4, need: 'RG' }]
    },
    {
      id: 6, ch: 1, name: 'The Garden Gate',
      hint: 'The gate is the only way through the wall.',
      rows: [
        '#############',
        '#.....#../..#',
        '#.../.#.....#',
        '#.....#.....#',
        '#.../....\\..#',
        '#.....#.....#',
        '#.....#.....#',
        '#.....#.....#',
        '#############'
      ],
      sources: [{ x: 1, y: 2, dir: 'E', color: 'R' }],
      buds: [{ x: 8, y: 1, need: 'R' }]
    },

    /* ---------------- Chapter 2 · Colours ---------------- */
    {
      id: 7, ch: 2, name: 'Two Lanterns',
      hint: 'Red and blue light cross paths. Keep each one on its own road.',
      rows: [
        '###########',
        '#..../.\\..#',
        '#.........#',
        '#.........#',
        '#.........#',
        '#..../....#',
        '#......\\..#',
        '###########'
      ],
      sources: [{ x: 1, y: 1, dir: 'E', color: 'R' }, { x: 1, y: 6, dir: 'E', color: 'B' }],
      buds: [{ x: 9, y: 1, need: 'B' }, { x: 9, y: 5, need: 'R' }]
    },
    {
      id: 8, ch: 2, name: 'Gold',
      hint: 'Red + Green = Yellow. Both lights must reach the same bud.',
      rows: [
        '###########',
        '#.........#',
        '#.........#',
        '#.........#',
        '#...\\....\\#',
        '#.........#',
        '#.........#',
        '#...\\.....#',
        '###########'
      ],
      sources: [{ x: 1, y: 7, dir: 'E', color: 'R' }, { x: 9, y: 1, dir: 'S', color: 'G' }],
      buds: [{ x: 6, y: 4, need: 'RG' }]
    },
    {
      id: 9, ch: 2, name: 'Sea Glass',
      hint: 'Green + Blue = Cyan, the colour of shallow Jeju water.',
      rows: [
        '###########',
        '#.../.....#',
        '#.........#',
        '#.........#',
        '#...\\..../#',
        '#.........#',
        '#.........#',
        '#........\\#',
        '###########'
      ],
      sources: [{ x: 1, y: 1, dir: 'E', color: 'G' }, { x: 1, y: 7, dir: 'E', color: 'B' }],
      buds: [{ x: 8, y: 4, need: 'GB' }]
    },
    {
      id: 10, ch: 2, name: 'Orchid',
      hint: 'Red + Blue = Magenta. Watch where two beams travel together.',
      rows: [
        '###########',
        '#.../.....#',
        '#.........#',
        '#.........#',
        '#...\\..../#',
        '#.........#',
        '#.........#',
        '#........\\#',
        '###########'
      ],
      sources: [{ x: 1, y: 1, dir: 'E', color: 'R' }, { x: 1, y: 7, dir: 'E', color: 'B' }],
      buds: [{ x: 6, y: 4, need: 'RB' }, { x: 4, y: 3, need: 'RB' }]
    },
    {
      id: 11, ch: 2, name: 'Daybreak',
      hint: 'Red + Green + Blue = White. Three lights, one bud.',
      rows: [
        '#############',
        '#../........#',
        '#...........#',
        '#...........#',
        '#../.....\\..#',
        '#...........#',
        '#...........#',
        '#........\\..#',
        '#############'
      ],
      sources: [
        { x: 1, y: 1, dir: 'E', color: 'R' },
        { x: 1, y: 7, dir: 'E', color: 'B' },
        { x: 6, y: 1, dir: 'S', color: 'G' }
      ],
      buds: [{ x: 6, y: 4, need: 'RGB' }]
    },
    {
      id: 12, ch: 2, name: 'Lantern Waltz',
      hint: 'Two lights weave together. Every bud asks for both.',
      rows: [
        '#############',
        '#../........#',
        '#...........#',
        '#...........#',
        '#...........#',
        '#../....../.#',
        '#...........#',
        '#...........#',
        '#.........\\.#',
        '#############'
      ],
      sources: [{ x: 1, y: 1, dir: 'E', color: 'R' }, { x: 1, y: 8, dir: 'E', color: 'G' }],
      buds: [{ x: 6, y: 5, need: 'RG' }, { x: 8, y: 5, need: 'RG' }]
    },

    /* ---------------- Chapter 3 · Dispersion ---------------- */
    {
      id: 13, ch: 3, name: 'Dispersion',
      hint: 'A prism splits white light: Red turns right, Green goes straight, Blue turns left.',
      rows: [
        '###########',
        '#.........#',
        '#.../.....#',
        '#.........#',
        '#...*.\\...#',
        '#.........#',
        '#.../.....#',
        '#.........#',
        '###########'
      ],
      sources: [{ x: 1, y: 4, dir: 'E', color: 'RGB' }],
      buds: [{ x: 7, y: 6, need: 'R' }, { x: 6, y: 1, need: 'G' }, { x: 1, y: 2, need: 'B' }]
    },
    {
      id: 14, ch: 3, name: 'Three Branches',
      hint: 'One white beam becomes three colours. Each colour needs its own mirror.',
      rows: [
        '###########',
        '#.........#',
        '#..../....#',
        '#.........#',
        '#.........#',
        '#....*..\\.#',
        '#.........#',
        '#.........#',
        '#..../....#',
        '###########'
      ],
      sources: [{ x: 1, y: 5, dir: 'E', color: 'RGB' }],
      buds: [{ x: 7, y: 8, need: 'R' }, { x: 8, y: 3, need: 'G' }, { x: 3, y: 2, need: 'B' }]
    },
    {
      id: 15, ch: 3, name: 'Fan & Mirror',
      hint: 'Send red and green to the same bud. Blue has its own window.',
      rows: [
        '#############',
        '#....\\......#',
        '#...........#',
        '#...........#',
        '#....*../...#',
        '#...........#',
        '#...........#',
        '#..../......#',
        '#...........#',
        '#############'
      ],
      sources: [{ x: 1, y: 4, dir: 'E', color: 'RGB' }],
      buds: [{ x: 8, y: 7, need: 'RG' }, { x: 10, y: 1, need: 'B' }]
    },
    {
      id: 16, ch: 3, name: 'Two Prisms',
      hint: 'Blue bends at the second prism and joins green. One bud turns cyan.',
      rows: [
        '#############',
        '#...\\../....#',
        '#...........#',
        '#...........#',
        '#...*..*....#',
        '#...........#',
        '#...........#',
        '#...........#',
        '#.../.......#',
        '#############'
      ],
      sources: [{ x: 1, y: 4, dir: 'E', color: 'RGB' }],
      buds: [{ x: 8, y: 8, need: 'R' }, { x: 9, y: 4, need: 'GB' }]
    },
    {
      id: 17, ch: 3, name: 'Spectrum Garden',
      hint: 'Three colours, three far buds. Follow each branch from the prism.',
      rows: [
        '##############',
        '#....\\.......#',
        '#............#',
        '#............#',
        '#............#',
        '#....*.../...#',
        '#............#',
        '#............#',
        '#..../..\\....#',
        '#............#',
        '##############'
      ],
      sources: [{ x: 1, y: 5, dir: 'E', color: 'RGB' }],
      buds: [{ x: 8, y: 3, need: 'R' }, { x: 9, y: 8, need: 'G' }, { x: 9, y: 1, need: 'B' }]
    },
    {
      id: 18, ch: 3, name: 'Rainbow Fold',
      hint: 'Red climbs back up to meet green on its way across.',
      rows: [
        '##############',
        '#....\\.......#',
        '#............#',
        '#....*..../..#',
        '#............#',
        '#............#',
        '#............#',
        '#..../...\\...#',
        '#............#',
        '#............#',
        '##############'
      ],
      sources: [{ x: 1, y: 3, dir: 'E', color: 'RGB' }],
      buds: [{ x: 8, y: 1, need: 'B' }, { x: 9, y: 3, need: 'RG' }, { x: 7, y: 7, need: 'R' }]
    }
,
    /* ---------------- Chapter 4 · Midnight ---------------- */
    {
      id: 19, ch: 4, name: 'Crown of Glass',
      hint: 'One white beam feeds five buds. Every mirror matters.',
      rows: [
        '###############',
        '#...\\.........#',
        '#.............#',
        '#.............#',
        '#.............#',
        '#...*....../..#',
        '#.............#',
        '#.............#',
        '#.../...\\.....#',
        '#.............#',
        '###############'
      ],
      sources: [{ x: 1, y: 5, dir: 'E', color: 'RGB' }],
      buds: [
        { x: 8, y: 6, need: 'R' }, { x: 8, y: 5, need: 'RG' }, { x: 8, y: 1, need: 'RB' },
        { x: 11, y: 7, need: 'G' }, { x: 10, y: 1, need: 'B' }
      ]
    },
    {
      id: 20, ch: 4, name: 'Mirror Lake',
      hint: 'The cyan bud waits where green and blue cross. Red turns north to meet them.',
      rows: [
        '###############',
        '#...\\...../...#',
        '#...*......./.#',
        '#.............#',
        '#.............#',
        '#.............#',
        '#.............#',
        '#.../....\\....#',
        '#.............#',
        '#.............#',
        '###############'
      ],
      sources: [{ x: 1, y: 2, dir: 'E', color: 'RGB' }],
      buds: [
        { x: 6, y: 7, need: 'R' }, { x: 9, y: 2, need: 'RG' }, { x: 10, y: 2, need: 'GB' }, { x: 12, y: 4, need: 'G' }
      ]
    },
    {
      id: 21, ch: 4, name: 'Midnight Weave',
      hint: 'A blue lantern and a prism share one garden. Keep the cyan bud clean.',
      rows: [
        '###############',
        '#...\\..../....#',
        '#...*......./.#',
        '#.............#',
        '#.............#',
        '#.............#',
        '#....../......#',
        '#.............#',
        '#.../...\\.....#',
        '#.............#',
        '#.............#',
        '###############'
      ],
      sources: [{ x: 1, y: 2, dir: 'E', color: 'RGB' }, { x: 1, y: 6, dir: 'E', color: 'B' }],
      buds: [
        { x: 6, y: 8, need: 'R' }, { x: 7, y: 8, need: 'RB' }, { x: 8, y: 2, need: 'RG' },
        { x: 9, y: 2, need: 'GB' }, { x: 12, y: 4, need: 'G' }
      ]
    }
,
    {
      id: 22, ch: 4, name: 'Prism Waltz',
      hint: 'Green goes straight through the second prism; blue bends and catches up to it.',
      rows: [
        '###############',
        '#...\\..../....#',
        '#.............#',
        '#...*...*.../.#',
        '#.............#',
        '#.............#',
        '#.............#',
        '#.../.........#',
        '#........\\....#',
        '#.............#',
        '###############'
      ],
      sources: [{ x: 1, y: 3, dir: 'E', color: 'RGB' }],
      buds: [
        { x: 9, y: 2, need: 'B' }, { x: 9, y: 3, need: 'GB' }, { x: 9, y: 7, need: 'RB' },
        { x: 6, y: 7, need: 'R' }, { x: 12, y: 5, need: 'G' }
      ]
    },
    {
      id: 23, ch: 4, name: 'Starlight Loom',
      hint: 'Six buds woven from one lantern. Blue takes a detour through the second prism.',
      rows: [
        '###############',
        '#...\\...../...#',
        '#.............#',
        '#...*......./.#',
        '#.............#',
        '#.............#',
        '#.........*../#',
        '#.../....\\....#',
        '#.............#',
        '#.............#',
        '#.............#',
        '###############'
      ],
      sources: [{ x: 1, y: 3, dir: 'E', color: 'RGB' }],
      buds: [
        { x: 9, y: 3, need: 'RG' }, { x: 10, y: 3, need: 'GB' }, { x: 9, y: 1, need: 'RB' },
        { x: 12, y: 5, need: 'G' }, { x: 6, y: 7, need: 'R' }, { x: 13, y: 8, need: 'B' }
      ]
    },
    {
      id: 24, ch: 4, name: 'Wickbloom',
      hint: 'The last night. Every colour, every crossing, and one white lantern to wake the garden.',
      rows: [
        '###############',
        '#...\\....../..#',
        '#...*......./.#',
        '#.............#',
        '#.............#',
        '#.............#',
        '#.............#',
        '#...........\\.#',
        '#.............#',
        '#.../.....\\...#',
        '#.............#',
        '###############'
      ],
      sources: [{ x: 1, y: 2, dir: 'E', color: 'RGB' }],
      buds: [
        { x: 10, y: 1, need: 'RB' }, { x: 10, y: 2, need: 'RG' }, { x: 11, y: 2, need: 'GB' },
        { x: 7, y: 9, need: 'R' }, { x: 10, y: 7, need: 'RG' }, { x: 11, y: 7, need: 'GB' }
      ]
    }
  ];

  if (typeof module === 'object' && module.exports) module.exports = LEVELS;
  else root.LUMEN_LEVELS = LEVELS;
}(typeof self !== 'undefined' ? self : this));
