import Layout from 'components/Layout/Layout';
import type { HeaderProps } from 'components/Header/Header';
import OptionsBar from 'components/OptionsBar/OptionsBar';
import Races from 'components/Races/Races';
import SeasonLinks from './SeasonLinks';
import CalendarSource from './CalendarSource';
import type RaceModel from '../../models/RaceModel';
import {
  calendarConfig,
  getDefaultDisplayYear,
  loadCalendarYear,
} from '../../utils/calendar-data';

export default async function Schedule({ year = getDefaultDisplayYear(), timezone, scheduleIntro }: {
  year?: number;
  timezone?: string;
  scheduleIntro?: HeaderProps['scheduleIntro'];
}) {
  const { races, source } = await loadCalendarYear(year);

  return (
    <Layout year={year} showCTABar scheduleIntro={scheduleIntro}>
      {!timezone && <OptionsBar />}
      <Races year={year} config={calendarConfig} races={races} timezone={timezone} />
      {source && (
        <CalendarSource
          source={source}
          datesOnly={races.every((race: RaceModel) => race.dateOnly && race.stageStatus === 'unpublished')}
        />
      )}
      {!timezone && <SeasonLinks />}
    </Layout>
  );
}
