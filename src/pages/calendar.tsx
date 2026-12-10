import React from "react";
import { useMemo, useState } from "react";
import { useRecoilValue } from "recoil";
import { Box, Page, Tabs } from "zmp-ui";
import BookingItem from "../components/book/booking";

const labels = {
  upcoming: "Sắp đến",
  finished: "Hoàn thành",
};

function CalendarPage() {
  const [status, setStatus] = useState<"upcoming" | "finished">("upcoming");

  return (
    <Page className="min-h-0">

    </Page>
  );
}

export default CalendarPage;
