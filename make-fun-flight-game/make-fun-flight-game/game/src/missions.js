// Mission definitions: ring courses with different goals, fuel and wind.
export const MISSIONS = [
  {
    name: 'First Delivery', brief: 'Take off, thread 6 rings over the fields, then land back on runway 36.',
    fuel: 100, wind: 0,
    rings: [[0, 260, -500], [700, 340, -1500], [1600, 420, -1900], [2300, 330, -700],
            [1900, 300, 500], [700, 280, 900]],
  },
  {
    name: 'Lake Circuit', brief: 'A low circuit over the lake. Mind the crosswind on final approach.',
    fuel: 85, wind: 6,
    rings: [[900, 300, -300], [2100, 240, 300], [2500, 380, 1300], [1200, 460, 2100],
            [-300, 380, 1900], [-900, 300, 600]],
  },
  {
    name: 'Ridge Runner', brief: 'Climb to the snowy ridge, dive through the high rings, come home light on fuel.',
    fuel: 70, wind: -8,
    rings: [[-800, 520, -900], [-1700, 900, -1900], [-2100, 1080, -2700], [-900, 760, -2900],
            [300, 520, -2100], [500, 340, -900]],
  },
];
