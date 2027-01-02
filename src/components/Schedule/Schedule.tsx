import Layout from 'components/Layout/Layout';
import OptionsBar from 'components/OptionsBar/OptionsBar';
import Races from 'components/Races/Races';
import type RaceModel from '../../models/RaceModel';
import {
  calendarConfig,
  getDefaultDisplayYear,
  loadCalendarYear,
} from '../../utils/calendar-data';

export default async function Schedule({ year = getDefaultDisplayYear(), timezone }: {
  year?: number;
  timezone?: string;
}) {
  const { races }: { races: RaceModel[] } = await loadCalendarYear(year);

  return (
    <Layout year={year} showCTABar>
      {!timezone && <OptionsBar />}
      <Races year={year} config={calendarConfig} races={races} timezone={timezone} />
    </Layout>
  );
}
