import {Sessions} from './Sessions';

export default class RaceModel {
  round: number;
  name: string;
  englishName?: string;
  location: string;
  englishLocation?: string;
  latitude?: string | number;
  longitude?: string | number;
  slug: string;
  localeKey: string;
  sessions?: Sessions;
  sessionTypes?: Record<string, string>;
  type?: string;
  category?: string;
  isMajor?: boolean;
  dateOnly?: boolean;
  locationTbc?: boolean;
  stageStatus?: string;
  startDate?: string;
  endDate?: string;
  tbc: boolean;
  canceled: boolean;
}
