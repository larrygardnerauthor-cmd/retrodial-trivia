import manifestData from '../../public/retrodial/data/manifest.json';
import allInTheFamily from '../../public/retrodial/data/all-in-the-family.json';
import mash from '../../public/retrodial/data/mash.json';
import happyDays from '../../public/retrodial/data/happy-days.json';
import bradyBunch from '../../public/retrodial/data/brady-bunch.json';
import threesCompany from '../../public/retrodial/data/threes-company.json';
import sanfordAndSon from '../../public/retrodial/data/sanford-and-son.json';
import theJeffersons from '../../public/retrodial/data/the-jeffersons.json';
import charliesAngels from '../../public/retrodial/data/charlies-angels.json';
import goodTimes from '../../public/retrodial/data/good-times.json';
import barneyMiller from '../../public/retrodial/data/barney-miller.json';
import columbo from '../../public/retrodial/data/columbo.json';
import theRockfordFiles from '../../public/retrodial/data/the-rockford-files.json';
import maryTylerMoore from '../../public/retrodial/data/mary-tyler-moore.json';
import wkrpInCincinnati from '../../public/retrodial/data/wkrp-in-cincinnati.json';
import laverneAndShirley from '../../public/retrodial/data/laverne-and-shirley.json';
import sixMillionDollarMan from '../../public/retrodial/data/six-million-dollar-man.json';
import theOddCouple from '../../public/retrodial/data/the-odd-couple.json';
import bobNewhartShow from '../../public/retrodial/data/bob-newhart-show.json';
import littleHouseOnThePrairie from '../../public/retrodial/data/little-house-on-the-prairie.json';
import wonderWoman from '../../public/retrodial/data/wonder-woman.json';
import taxi from '../../public/retrodial/data/taxi.json';
import welcomeBackKotter from '../../public/retrodial/data/welcome-back-kotter.json';
import starskyAndHutch from '../../public/retrodial/data/starsky-and-hutch.json';
import carolBurnettShow from '../../public/retrodial/data/carol-burnett-show.json';
import bionicWoman from '../../public/retrodial/data/bionic-woman.json';

export interface ShowMeta {
  id: string;
  title: string;
  file: string;
  amazonQuery: string;
  amazonUrl?: string;
}

export interface RawTriviaQuestion {
  q: string;
  a: string[];
  correct: number;
  fact: string;
}

export interface ShowDataset {
  id: string;
  title: string;
  amazonQuery: string;
  amazonUrl?: string;
  questions: RawTriviaQuestion[];
}

export const SHOWS_MANIFEST: ShowMeta[] = manifestData.shows;

export const SHOWS_BY_ID: Record<string, ShowDataset> = {
  'all-in-the-family': allInTheFamily,
  'mash': mash,
  'happy-days': happyDays,
  'brady-bunch': bradyBunch,
  'threes-company': threesCompany,
  'sanford-and-son': sanfordAndSon,
  'the-jeffersons': theJeffersons,
  'charlies-angels': charliesAngels,
  'good-times': goodTimes,
  'barney-miller': barneyMiller,
  'columbo': columbo,
  'the-rockford-files': theRockfordFiles,
  'mary-tyler-moore': maryTylerMoore,
  'wkrp-in-cincinnati': wkrpInCincinnati,
  'laverne-and-shirley': laverneAndShirley,
  'six-million-dollar-man': sixMillionDollarMan,
  'the-odd-couple': theOddCouple,
  'bob-newhart-show': bobNewhartShow,
  'little-house-on-the-prairie': littleHouseOnThePrairie,
  'wonder-woman': wonderWoman,
  'taxi': taxi,
  'welcome-back-kotter': welcomeBackKotter,
  'starsky-and-hutch': starskyAndHutch,
  'carol-burnett-show': carolBurnettShow,
  'bionic-woman': bionicWoman,
};
