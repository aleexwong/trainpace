import { COURSE_ELEVATION_NOTE, isMeasuredCourse } from "../courseElevation";

/** Says where a course's elevation figures come from. Holds its place while they load. */
export function CourseElevationNote({ raceKey, fromGpx }: { raceKey?: string; fromGpx: boolean }) {
  const measured = !!raceKey && isMeasuredCourse(raceKey);
  return (
    <p className="mt-2 min-h-8 sm:min-h-4 text-xs text-gray-500">
      {measured
        ? COURSE_ELEVATION_NOTE
        : fromGpx && "Elevation comes from the course's GPX track."}
    </p>
  );
}
