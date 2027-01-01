import { Amenities } from "@/features/amenities/Amenities.tsx";
import { Interiors } from "@/features/interiors/Interiors.tsx";
import { Location } from "@/features/location/Location.tsx";
import { Tour } from "@/features/tour/Tour.tsx";

export function Home() {
  return (
    <>
      <Tour />
      <Interiors />
      <Amenities />
      <Location />
    </>
  );
}
