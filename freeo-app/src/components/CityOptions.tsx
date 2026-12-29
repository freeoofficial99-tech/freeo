import { TIER_1_CITIES, TIER_2_CITIES_BY_STATE } from '@/lib/locationUtils';

export default function CityOptions() {
  return (
    <>
      <optgroup label="Popular cities">
        {TIER_1_CITIES.map((city) => <option key={city}>{city}</option>)}
      </optgroup>
      {Object.entries(TIER_2_CITIES_BY_STATE).map(([state, cities]) => (
        <optgroup key={state} label={state}>
          {cities.map((city) => <option key={city}>{city}</option>)}
        </optgroup>
      ))}
    </>
  );
}
