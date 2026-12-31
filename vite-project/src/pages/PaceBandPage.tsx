import { Helmet } from "react-helmet-async";
import { PaceBandBuilder } from "@/features/pace-band";
import { PACE_BAND_DESCRIPTION, STATIC_PAGE_TITLES } from "@/lib/seo/titles";
import { BASE_URL } from "@/lib/seo/types";

export default function PaceBandPage() {
  return (
    <>
      <Helmet>
        <title>{STATIC_PAGE_TITLES["/pace-band"]}</title>
        <meta name="description" content={PACE_BAND_DESCRIPTION} />
        <link rel="canonical" href={`${BASE_URL}/pace-band`} />
      </Helmet>
      <PaceBandBuilder />
    </>
  );
}
