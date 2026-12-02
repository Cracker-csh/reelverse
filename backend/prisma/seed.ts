import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface SeedMovie {
  title: string;
  releaseYear: number;
  duration: number;
  director: string;
  popularity: number;
  tagline: string;
  description: string;
  genres: string[];
}

const MOVIES: SeedMovie[] = [
  {
    title: 'Inception',
    releaseYear: 2010,
    duration: 148,
    director: 'Christopher Nolan',
    popularity: 97.4,
    tagline: 'Your mind is the scene of the crime.',
    description:
      'A skilled thief who steals corporate secrets through dream-sharing technology is offered a chance to erase his criminal history by planting an idea deep inside a target subconscious.',
    genres: ['Sci-Fi', 'Thriller', 'Action'],
  },
  {
    title: 'Blade Runner 2049',
    releaseYear: 2017,
    duration: 164,
    director: 'Denis Villeneuve',
    popularity: 92.8,
    tagline: 'More human than human was our motto.',
    description:
      'A young blade runner unearths a long-buried secret with the potential to plunge society into chaos, leading him on a haunting search for Rick Deckard.',
    genres: ['Sci-Fi', 'Drama', 'Thriller'],
  },
  {
    title: 'Interstellar',
    releaseYear: 2014,
    duration: 169,
    director: 'Christopher Nolan',
    popularity: 96.9,
    tagline: 'Mankind was born on Earth. It was never meant to die here.',
    description:
      'When Earth becomes uninhabitable, a former NASA pilot leads a desperate crew through a newly discovered wormhole to locate a habitable world for humanity.',
    genres: ['Sci-Fi', 'Drama'],
  },
  {
    title: 'Parasite',
    releaseYear: 2019,
    duration: 132,
    director: 'Bong Joon-ho',
    popularity: 94.5,
    tagline: 'Act like you own the place.',
    description:
      'Greed and class discrimination threaten a newly formed symbiotic relationship between the wealthy Park family and the destitute Kim household.',
    genres: ['Thriller', 'Drama', 'Comedy'],
  },
  {
    title: 'The Dark Knight',
    releaseYear: 2008,
    duration: 152,
    director: 'Christopher Nolan',
    popularity: 98.2,
    tagline: 'Why so serious?',
    description:
      'When the menace known as the Joker wreaks havoc on Gotham City, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.',
    genres: ['Action', 'Thriller', 'Drama'],
  },
  {
    title: 'Dune: Part Two',
    releaseYear: 2024,
    duration: 166,
    director: 'Denis Villeneuve',
    popularity: 96.1,
    tagline: 'Long live the fighters.',
    description:
      'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family on Arrakis.',
    genres: ['Sci-Fi', 'Action', 'Drama'],
  },
  {
    title: 'Arrival',
    releaseYear: 2016,
    duration: 116,
    director: 'Denis Villeneuve',
    popularity: 88.6,
    tagline: 'Why are they here?',
    description:
      'A linguist works with the military to communicate with alien lifeforms after twelve mysterious spacecraft touch down across the globe.',
    genres: ['Sci-Fi', 'Drama'],
  },
  {
    title: 'Ex Machina',
    releaseYear: 2014,
    duration: 108,
    director: 'Alex Garland',
    popularity: 86.2,
    tagline: 'There is nothing more human than the will to survive.',
    description:
      'A young programmer is selected to participate in a ground-breaking experiment in synthetic intelligence by evaluating the human qualities of a highly advanced humanoid A.I.',
    genres: ['Sci-Fi', 'Thriller'],
  },
  {
    title: 'Mad Max: Fury Road',
    releaseYear: 2015,
    duration: 120,
    director: 'George Miller',
    popularity: 91.4,
    tagline: 'What a lovely day.',
    description:
      'In a post-apocalyptic wasteland, a woman rebels against a tyrannical ruler in search for her homeland with the aid of a group of female prisoners and a drifter named Max.',
    genres: ['Action', 'Sci-Fi', 'Thriller'],
  },
  {
    title: 'John Wick: Chapter 4',
    releaseYear: 2023,
    duration: 169,
    director: 'Chad Stahelski',
    popularity: 90.7,
    tagline: 'No way back, one way out.',
    description:
      'John Wick uncovers a path to defeating The High Table, but before he can earn his freedom, he must face off against a new enemy with powerful alliances across the globe.',
    genres: ['Action', 'Thriller'],
  },
  {
    title: 'Se7en',
    releaseYear: 1995,
    duration: 127,
    director: 'David Fincher',
    popularity: 89.8,
    tagline: 'Seven deadly sins. Seven ways to die.',
    description:
      'Two detectives, a rookie and a veteran, hunt a serial killer who uses the seven deadly sins as his motives.',
    genres: ['Thriller', 'Drama'],
  },
  {
    title: 'Prisoners',
    releaseYear: 2013,
    duration: 153,
    director: 'Denis Villeneuve',
    popularity: 85.9,
    tagline: 'Every moment matters.',
    description:
      'When Keller Dover’s daughter and her friend go missing, he takes matters into his own hands as the police pursue multiple leads and the pressure mounts.',
    genres: ['Thriller', 'Drama'],
  },
  {
    title: 'Shutter Island',
    releaseYear: 2010,
    duration: 138,
    director: 'Martin Scorsese',
    popularity: 88.1,
    tagline: 'Some places never let you go.',
    description:
      'A U.S. Marshal investigates a psychiatric facility on a remote island after a patient vanishes, uncovering unsettling truths about the institution and himself.',
    genres: ['Thriller', 'Drama'],
  },
  {
    title: 'Get Out',
    releaseYear: 2017,
    duration: 104,
    director: 'Jordan Peele',
    popularity: 89.2,
    tagline: 'Just because you are invited does not mean you are welcome.',
    description:
      'A young Black man visits his girlfriend’s family estate for the weekend, where his simmering uneasiness about their reception reaches a boiling point.',
    genres: ['Horror', 'Thriller'],
  },
  {
    title: 'Hereditary',
    releaseYear: 2018,
    duration: 127,
    director: 'Ari Aster',
    popularity: 83.4,
    tagline: 'Every family tree hides a secret.',
    description:
      'A grieving family is haunted by tragic and disturbing occurrences after the death of their secretive grandmother.',
    genres: ['Horror', 'Drama'],
  },
  {
    title: 'A Quiet Place',
    releaseYear: 2018,
    duration: 90,
    director: 'John Krasinski',
    popularity: 84.7,
    tagline: 'If they hear you, they hunt you.',
    description:
      'In a post-apocalyptic world, a family is forced to live in silence while hiding from blind monsters with ultra-sensitive hearing.',
    genres: ['Horror', 'Sci-Fi', 'Thriller'],
  },
  {
    title: 'The Shining',
    releaseYear: 1980,
    duration: 146,
    director: 'Stanley Kubrick',
    popularity: 87.5,
    tagline: 'A masterpiece of modern horror.',
    description:
      'A family heads to an isolated hotel for the winter where a sinister presence influences the father into violence while his psychic son sees horrific forebodings.',
    genres: ['Horror', 'Drama'],
  },
  {
    title: 'Talk to Me',
    releaseYear: 2022,
    duration: 95,
    director: 'Danny Philippou',
    popularity: 81.2,
    tagline: 'You let them in.',
    description:
      'When a group of friends discover how to conjure spirits using an embalmed hand, they become hooked on the new thrill until one of them goes too far.',
    genres: ['Horror', 'Thriller'],
  },
  {
    title: 'Whiplash',
    releaseYear: 2014,
    duration: 107,
    director: 'Damien Chazelle',
    popularity: 91.8,
    tagline: 'The road to greatness can take you to the edge.',
    description:
      'A promising young drummer enrolls at a cut-throat music conservatory where his dreams of greatness are mentored by an abusive, perfectionist instructor.',
    genres: ['Drama'],
  },
  {
    title: 'Oppenheimer',
    releaseYear: 2023,
    duration: 180,
    director: 'Christopher Nolan',
    popularity: 95.3,
    tagline: 'The world forever changes.',
    description:
      'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb during World War II.',
    genres: ['Drama', 'Thriller'],
  },
  {
    title: 'The Shawshank Redemption',
    releaseYear: 1994,
    duration: 142,
    director: 'Frank Darabont',
    popularity: 95.7,
    tagline: 'Fear can hold you prisoner. Hope can set you free.',
    description:
      'Over the course of several years, two convicts form a friendship, seeking consolation and eventual redemption through basic compassion.',
    genres: ['Drama'],
  },
  {
    title: 'Past Lives',
    releaseYear: 2023,
    duration: 106,
    director: 'Celine Song',
    popularity: 82.9,
    tagline: 'Destiny is a choice.',
    description:
      'Two deeply connected childhood friends are wrested apart after one family emigrates from South Korea, only to reunite in New York twenty years later.',
    genres: ['Romance', 'Drama'],
  },
  {
    title: 'La La Land',
    releaseYear: 2016,
    duration: 128,
    director: 'Damien Chazelle',
    popularity: 88.9,
    tagline: 'Here is to the fools who dream.',
    description:
      'While navigating their careers in Los Angeles, a jazz pianist and an aspiring actress fall in love while attempting to reconcile their aspirations for the future.',
    genres: ['Romance', 'Drama', 'Comedy'],
  },
  {
    title: 'Eternal Sunshine of the Spotless Mind',
    releaseYear: 2004,
    duration: 108,
    director: 'Michel Gondry',
    popularity: 86.7,
    tagline: 'You can erase someone from your mind. Getting them out of your heart is another story.',
    description:
      'When their relationship turns sour, a couple undergoes a medical procedure to have each other erased from their memories forever.',
    genres: ['Romance', 'Sci-Fi', 'Drama'],
  },
  {
    title: 'Before Sunrise',
    releaseYear: 1995,
    duration: 101,
    director: 'Richard Linklater',
    popularity: 80.5,
    tagline: 'Can the greatest romance of your life last only one night?',
    description:
      'A young man and woman meet on a train in Europe and wind up spending one evening together in Vienna, knowing it may be their only night together.',
    genres: ['Romance', 'Drama'],
  },
  {
    title: 'The Grand Budapest Hotel',
    releaseYear: 2014,
    duration: 99,
    director: 'Wes Anderson',
    popularity: 87.9,
    tagline: 'A perfect holiday without leaving home.',
    description:
      'A writer encounters the owner of an aging high-class hotel, who tells him of his early years serving as a lobby boy in the hotel’s glorious years.',
    genres: ['Comedy', 'Drama'],
  },
  {
    title: 'Knives Out',
    releaseYear: 2019,
    duration: 130,
    director: 'Rian Johnson',
    popularity: 89.5,
    tagline: 'Everyone has a motive. No one has a clue.',
    description:
      'A sharp-tongued detective investigates the death of the patriarch of an eccentric, combative family following his 85th birthday celebration.',
    genres: ['Comedy', 'Thriller'],
  },
  {
    title: 'Everything Everywhere All at Once',
    releaseYear: 2022,
    duration: 139,
    director: 'Daniel Kwan & Daniel Scheinert',
    popularity: 93.1,
    tagline: 'The universe is so much bigger than you realize.',
    description:
      'A middle-aged Chinese immigrant is swept up into an insane adventure in which she alone can save existence by exploring other universes.',
    genres: ['Sci-Fi', 'Action', 'Comedy'],
  },
  {
    title: 'Superbad',
    releaseYear: 2007,
    duration: 113,
    director: 'Greg Mottola',
    popularity: 82.1,
    tagline: 'Come and get some.',
    description:
      'Two co-dependent high school seniors are forced to deal with separation anxiety after their plan to stage a booze-soaked party goes awry.',
    genres: ['Comedy'],
  },
  {
    title: 'The Holdovers',
    releaseYear: 2023,
    duration: 133,
    director: 'Alexander Payne',
    popularity: 81.8,
    tagline: 'Discomfort loves company.',
    description:
      'A curmudgeonly instructor at a New England prep school remains on campus during Christmas break to babysit a handful of students with nowhere to go.',
    genres: ['Comedy', 'Drama'],
  },
  {
    title: 'Spider-Man: Across the Spider-Verse',
    releaseYear: 2023,
    duration: 140,
    director: 'Joaquim Dos Santos',
    popularity: 95.1,
    tagline: 'It is how you wear the mask that matters.',
    description:
      'Miles Morales catapults across the Multiverse, where he encounters a team of Spider-People charged with protecting its very existence.',
    genres: ['Animation', 'Action', 'Sci-Fi'],
  },
  {
    title: 'Spirited Away',
    releaseYear: 2001,
    duration: 125,
    director: 'Hayao Miyazaki',
    popularity: 93.8,
    tagline: 'The tunnel led Chihiro to a mysterious town.',
    description:
      'During her family’s move to the suburbs, a sullen ten-year-old girl wanders into a world ruled by gods, witches, and spirits where humans are changed into beasts.',
    genres: ['Animation', 'Drama'],
  },
  {
    title: 'WALL-E',
    releaseYear: 2008,
    duration: 98,
    director: 'Andrew Stanton',
    popularity: 89.4,
    tagline: 'After 700 years of doing what he was built for, he will discover what he was meant for.',
    description:
      'In the distant future, a small waste-collecting robot inadvertently embarks on a space journey that will ultimately decide the fate of mankind.',
    genres: ['Animation', 'Sci-Fi', 'Romance'],
  },
  {
    title: 'Your Name',
    releaseYear: 2016,
    duration: 106,
    director: 'Makoto Shinkai',
    popularity: 88.3,
    tagline: 'A story of distance and fate.',
    description:
      'Two teenagers share a profound, magical connection upon discovering they are swapping bodies across time and distance.',
    genres: ['Animation', 'Romance', 'Drama'],
  },
  {
    title: 'Top Gun: Maverick',
    releaseYear: 2022,
    duration: 130,
    director: 'Joseph Kosinski',
    popularity: 92.4,
    tagline: 'Feel the need. The need for speed.',
    description:
      'After thirty years, Maverick is still pushing the envelope as a top naval aviator, training a new detachment of graduates for a specialized mission.',
    genres: ['Action', 'Drama'],
  },
  {
    title: 'The Batman',
    releaseYear: 2022,
    duration: 176,
    director: 'Matt Reeves',
    popularity: 91.2,
    tagline: 'Unmask the truth.',
    description:
      'When a sadistic serial killer begins murdering key political figures in Gotham, Batman is forced to investigate the city’s hidden corruption.',
    genres: ['Action', 'Thriller', 'Drama'],
  },
];

const ALL_GENRES = [
  'Action',
  'Thriller',
  'Sci-Fi',
  'Comedy',
  'Drama',
  'Horror',
  'Romance',
  'Animation',
];

async function main() {
  console.log('Seeding REELVERSE database...');

  // Clean existing seeded data cleanly in order
  await prisma.watchlist.deleteMany();
  await prisma.review.deleteMany();
  await prisma.rating.deleteMany();
  await prisma.movieGenre.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.movie.deleteMany();
  await prisma.user.deleteMany();

  // Create Genres
  const genreMap = new Map<string, number>();
  for (const name of ALL_GENRES) {
    const genre = await prisma.genre.create({ data: { name } });
    genreMap.set(name, genre.id);
  }

  // Load local poster files so seeded movies link directly to authentic posters
  const postersDir = path.resolve(__dirname, '..', 'public', 'posters');
  const posterFiles = fs.existsSync(postersDir) ? fs.readdirSync(postersDir) : [];

  // Create Movies
  const movieByTitle = new Map<string, number>();
  for (const m of MOVIES) {
    const slug = m.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const matchedPoster = posterFiles.find((f) => {
      const noExt = f.replace(/\.[^.]+$/, '');
      return noExt === slug || noExt.endsWith(`-${slug}`);
    });

    const created = await prisma.movie.create({
      data: {
        title: m.title,
        releaseYear: m.releaseYear,
        duration: m.duration,
        director: m.director,
        popularity: m.popularity,
        tagline: m.tagline,
        description: m.description,
        posterPath: matchedPoster ? `/posters/${matchedPoster}` : '/api/posters/0',
      },
    });
    if (!matchedPoster) {
      await prisma.movie.update({
        where: { id: created.id },
        data: { posterPath: `/api/posters/${created.id}` },
      });
    }

    for (const gName of m.genres) {
      const gid = genreMap.get(gName);
      if (gid) {
        await prisma.movieGenre.create({
          data: { movieId: created.id, genreId: gid },
        });
      }
    }
    movieByTitle.set(m.title, created.id);
  }

  // Create Demo Account + Sample Critic Accounts
  const demoPasswordHash = await bcrypt.hash('Reelverse@2026', 12);
  const criticPasswordHash = await bcrypt.hash('CriticSample@2026', 10);

  const demoUser = await prisma.user.create({
    data: {
      name: 'Aarav Mehta (Demo)',
      email: 'demo@reelverse.app',
      passwordHash: demoPasswordHash,
      isDemo: true,
    },
  });

  const sampleUsers = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Elena Vance [Sample]',
        email: 'elena.sample@reelverse.app',
        passwordHash: criticPasswordHash,
        isDemo: true,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Marcus Chen [Sample]',
        email: 'marcus.sample@reelverse.app',
        passwordHash: criticPasswordHash,
        isDemo: true,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Priya Nair [Sample]',
        email: 'priya.sample@reelverse.app',
        passwordHash: criticPasswordHash,
        isDemo: true,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Julian Cole [Sample]',
        email: 'julian.sample@reelverse.app',
        passwordHash: criticPasswordHash,
        isDemo: true,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Sora Takahashi [Sample]',
        email: 'sora.sample@reelverse.app',
        passwordHash: criticPasswordHash,
        isDemo: true,
      },
    }),
    prisma.user.create({
      data: {
        name: 'Devon Brooks [Sample]',
        email: 'devon.sample@reelverse.app',
        passwordHash: criticPasswordHash,
        isDemo: true,
      },
    }),
  ]);

  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000);

  // Curated rating matrix so collaborative filtering, genre analysis, and trends are realistic & rich
  const ratingSeeds: Array<{
    userId: number;
    scores: Array<[string, number, number]>; // [movieTitle, score, daysAgo]
  }> = [
    {
      userId: demoUser.id,
      scores: [
        ['Inception', 5, 11],
        ['Blade Runner 2049', 5, 10],
        ['Interstellar', 5, 9],
        ['The Dark Knight', 5, 7],
        ['Ex Machina', 4, 5],
        ['Parasite', 5, 3],
        ['Whiplash', 4, 2],
        ['Superbad', 2, 1],
      ],
    },
    {
      // Elena: Sci-Fi & Thriller specialist
      userId: sampleUsers[0].id,
      scores: [
        ['Inception', 5, 13],
        ['Blade Runner 2049', 5, 12],
        ['Interstellar', 4, 11],
        ['Arrival', 5, 10],
        ['Ex Machina', 5, 9],
        ['Dune: Part Two', 5, 8],
        ['Se7en', 4, 6],
        ['Prisoners', 5, 5],
        ['The Batman', 4, 3],
        ['Superbad', 2, 2],
      ],
    },
    {
      // Marcus: Action & Thriller fan
      userId: sampleUsers[1].id,
      scores: [
        ['The Dark Knight', 5, 14],
        ['Mad Max: Fury Road', 5, 13],
        ['John Wick: Chapter 4', 5, 12],
        ['Top Gun: Maverick', 4, 10],
        ['Inception', 5, 8],
        ['Dune: Part Two', 5, 7],
        ['The Batman', 4, 6],
        ['Se7en', 4, 4],
        ['Past Lives', 3, 2],
        ['Before Sunrise', 3, 1],
      ],
    },
    {
      // Priya: Drama, Romance & Indie
      userId: sampleUsers[2].id,
      scores: [
        ['Parasite', 5, 12],
        ['Whiplash', 5, 11],
        ['Oppenheimer', 5, 9],
        ['Past Lives', 5, 8],
        ['La La Land', 5, 7],
        ['Eternal Sunshine of the Spotless Mind', 5, 6],
        ['Before Sunrise', 4, 4],
        ['The Shawshank Redemption', 5, 3],
        ['The Holdovers', 4, 2],
        ['John Wick: Chapter 4', 2, 1],
      ],
    },
    {
      // Julian: Horror & Psychological Thriller
      userId: sampleUsers[3].id,
      scores: [
        ['Get Out', 5, 13],
        ['Hereditary', 5, 11],
        ['A Quiet Place', 4, 10],
        ['The Shining', 5, 8],
        ['Talk to Me', 4, 7],
        ['Shutter Island', 4, 5],
        ['Prisoners', 4, 4],
        ['Se7en', 5, 3],
        ['La La Land', 2, 2],
        ['Superbad', 3, 1],
      ],
    },
    {
      // Sora: Animation & Sci-Fi
      userId: sampleUsers[4].id,
      scores: [
        ['Spider-Man: Across the Spider-Verse', 5, 14],
        ['Spirited Away', 5, 12],
        ['WALL-E', 5, 10],
        ['Your Name', 5, 9],
        ['Everything Everywhere All at Once', 5, 7],
        ['Arrival', 4, 5],
        ['Interstellar', 5, 4],
        ['Blade Runner 2049', 4, 2],
        ['Hereditary', 2, 1],
      ],
    },
    {
      // Devon: Comedy, Mystery & Balanced Critic
      userId: sampleUsers[5].id,
      scores: [
        ['Knives Out', 5, 12],
        ['The Grand Budapest Hotel', 5, 10],
        ['Parasite', 5, 9],
        ['The Holdovers', 4, 8],
        ['Superbad', 4, 7],
        ['Everything Everywhere All at Once', 4, 6],
        ['Oppenheimer', 4, 4],
        ['Top Gun: Maverick', 4, 3],
        ['Get Out', 4, 2],
        ['Talk to Me', 3, 1],
        ['Shutter Island', 4, 0],
        ['The Shawshank Redemption', 5, 0],
        ['Spider-Man: Across the Spider-Verse', 5, 0],
        ['Mad Max: Fury Road', 4, 0],
        ['Spirited Away', 5, 0],
        ['WALL-E', 4, 0],
        ['Your Name', 4, 0],
        ['The Shining', 4, 0],
        ['A Quiet Place', 4, 0],
        ['Before Sunrise', 4, 0],
        ['Eternal Sunshine of the Spotless Mind', 4, 0],
        ['La La Land', 4, 0],
        ['Past Lives', 4, 0],
        ['John Wick: Chapter 4', 4, 0],
        ['Ex Machina', 4, 0],
      ],
    },
  ];

  for (const seed of ratingSeeds) {
    for (const [title, score, ago] of seed.scores) {
      const movieId = movieByTitle.get(title);
      if (!movieId) continue;
      const createdAt = daysAgo(ago);
      await prisma.rating.create({
        data: {
          userId: seed.userId,
          movieId,
          score,
          isDemo: true,
          createdAt,
          updatedAt: createdAt,
        },
      });
    }
  }

  // Seed Sample Reviews
  const reviewSeeds: Array<[number, string, string, number]> = [
    [
      sampleUsers[0].id,
      'Blade Runner 2049',
      'Roger Deakins turns every frame into a haunting architectural painting. Visually hypnotic sci-fi that rewards patient viewers.',
      9,
    ],
    [
      sampleUsers[0].id,
      'Arrival',
      'A deeply moving meditation on language, grief, and non-linear time. Rare sci-fi where intellect and emotion carry equal weight.',
      7,
    ],
    [
      sampleUsers[1].id,
      'The Dark Knight',
      'Relentless pacing, unforgettable moral dilemmas, and an iconic antagonist performance that still defines modern crime thrillers.',
      10,
    ],
    [
      sampleUsers[1].id,
      'Mad Max: Fury Road',
      'Pure kinetic cinema. Minimal dialogue, extraordinary practical stunt choreography, and relentless forward momentum.',
      8,
    ],
    [
      sampleUsers[2].id,
      'Parasite',
      'Razor-sharp social satire that pivots effortlessly from dark comedy into gripping suspense without losing thematic focus.',
      6,
    ],
    [
      sampleUsers[2].id,
      'Whiplash',
      'Edited with the precision of a drum solo. The final ten minutes leave you breathless.',
      5,
    ],
    [
      sampleUsers[3].id,
      'Get Out',
      'Every line of dialogue pulls double duty on a rewatch. Masterful tonal control between dread and biting satire.',
      4,
    ],
    [
      sampleUsers[4].id,
      'Spider-Man: Across the Spider-Verse',
      'Boundary-pushing animation where every universe has its own distinct painterly visual grammar.',
      3,
    ],
    [
      demoUser.id,
      'Inception',
      'Layered heist architecture paired with Hans Zimmer’s thunderous score. Still holds up brilliantly.',
      2,
    ],
  ];

  for (const [userId, title, content, ago] of reviewSeeds) {
    const movieId = movieByTitle.get(title);
    if (!movieId) continue;
    await prisma.review.create({
      data: {
        userId,
        movieId,
        content,
        isDemo: true,
        createdAt: daysAgo(ago),
      },
    });
  }

  // Seed Demo User Watchlist
  const demoWatchlistTitles = [
    'Dune: Part Two',
    'Arrival',
    'Prisoners',
    'Spider-Man: Across the Spider-Verse',
  ];
  for (const title of demoWatchlistTitles) {
    const movieId = movieByTitle.get(title);
    if (!movieId) continue;
    await prisma.watchlist.create({
      data: {
        userId: demoUser.id,
        movieId,
      },
    });
  }

  console.log(`Seeded ${MOVIES.length} movies, ${ALL_GENRES.length} genres, and sample ratings/reviews.`);
  console.log('Demo login: demo@reelverse.app / Reelverse@2026');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
