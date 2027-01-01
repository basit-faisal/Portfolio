/**
 * The four volumes on the desk, bottom to top.
 *
 * Titles and authors are the published books, not stand-ins:
 *   Gregory Zuckerman, The Man Who Solved the Market, Portfolio, 2019
 *   Jeffry A. Borror, Q for Mortals, the standard tutorial in q / kdb+
 *   Martin Kleppmann, Designing Data-Intensive Applications, O'Reilly, 2017
 *   Steven E. Shreve, Stochastic Calculus for Finance II, Springer, 2004
 *     (the continuous-time volume written for the Carnegie Mellon
 *     computational-finance course)
 */
export type Reading = {
  title: string;
  subtitle: string;
  author: string;
  /** Cloth colour of the cover, also used for the model on the desk. */
  cloth: string;
  ink: string;
  accent: string;
};

export const readingStack: Reading[] = [
  {
    title: 'The Man Who Solved the Market',
    subtitle: 'How Jim Simons Launched the Quant Revolution',
    author: 'Gregory Zuckerman',
    cloth: '#152033',
    ink: '#f4e7c8',
    accent: '#c6a15b'
  },
  {
    title: 'Q for Mortals',
    subtitle: 'A Tutorial in q Programming',
    author: 'Jeffry A. Borror',
    cloth: '#14241c',
    ink: '#d7f2df',
    accent: '#3d8f62'
  },
  {
    title: 'Designing Data-Intensive Applications',
    subtitle: 'Reliable, Scalable, and Maintainable Systems',
    author: 'Martin Kleppmann',
    cloth: '#f3efe4',
    ink: '#1c1c1c',
    accent: '#c4552a'
  },
  {
    title: 'Stochastic Calculus for Finance II',
    subtitle: 'Continuous-Time Models',
    author: 'Steven E. Shreve',
    cloth: '#6e2430',
    ink: '#f6ecd6',
    accent: '#e2c27a'
  }
];
