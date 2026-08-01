import { useEffect, useState } from "react";
import { IconClock } from "./Icons.jsx";

const timeFmt = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * Live wall clock for the navbar. Ticks aligned to the top of each second so
 * the seconds digit doesn't visibly drift from the system clock.
 */
export function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeoutId;
    const schedule = () => {
      timeoutId = setTimeout(() => {
        setNow(new Date());
        schedule();
      }, 1000 - (Date.now() % 1000));
    };
    schedule();
    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <div className="clock" title={now.toString()}>
      <IconClock />
      <div className="clock-text">
        <span className="clock-time">{timeFmt.format(now)}</span>
        <span className="clock-date">{dateFmt.format(now)}</span>
      </div>
    </div>
  );
}
