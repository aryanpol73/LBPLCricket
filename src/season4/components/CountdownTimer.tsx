import { useEffect, useState } from "react";
import { Card } from "@/season4/components/ui/card";
import { Clock } from "lucide-react";

interface CountdownTimerProps {
  targetDate: Date;
  matchNo?: number;
  matchLabel: string;
}

export const CountdownTimer = ({ targetDate, matchNo, matchLabel }: CountdownTimerProps) => {
  const countdownTarget = targetDate;
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = countdownTarget.getTime() - new Date().getTime();

      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [countdownTarget]);

  return (
    <Card className="p-4 shadow-card">
      <div className="flex items-center gap-2 mb-3">
        <Clock className="text-s4-sky" size={20} />
        <h3 className="font-bold text-foreground text-base">{matchLabel}</h3>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[
          { label: "Days", value: timeLeft.days },
          { label: "Hours", value: timeLeft.hours },
          { label: "Mins", value: timeLeft.minutes },
          { label: "Secs", value: timeLeft.seconds },
        ].map((item) => (
          <div key={item.label} className="text-center">
            <div className="bg-gradient-to-br from-s4-royal to-s4-violet text-white rounded-lg p-2 md:p-3 mb-1 shadow-glow">
              <p className="font-score text-xl md:text-2xl font-bold">{String(item.value).padStart(2, "0")}</p>
            </div>
            <p className="text-[10px] md:text-xs text-muted-foreground font-medium">{item.label}</p>
          </div>
        ))}
      </div>
    </Card>
  );
};
