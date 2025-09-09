import React, { useState } from "react";
import { RadiologyHeader } from "./header/radiology-header.component";
import { RadiologyTabs } from "./radiology-tabs/radiology-tabs.component";
import RadiologySummaryTiles from "./summary-tiles/radiology-summary-tiles.component";
import dayjs from "dayjs";
import { useDefineAppContext } from "@openmrs/esm-framework";
import { DateFilterContext } from "./types";

const Radiology: React.FC = () => {
  const [dateRange, setDateRange] = useState<Date[]>([
    dayjs().startOf("day").toDate(),
    new Date(),
  ]);
  useDefineAppContext<DateFilterContext>("radiology-date-filter", {
    dateRange,
    setDateRange,
  });
  return (
    <div className={`omrs-main-content`}>
      <RadiologyHeader />
      <RadiologySummaryTiles />
      <RadiologyTabs />
    </div>
  );
};

export default Radiology;
