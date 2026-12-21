import { CalendarCheck, Check, ContactRound, Flag, PhoneCall, Sparkles, UserRound, Workflow } from "lucide-react";

export function StrategyVisual() {
  return (
    <svg viewBox="0 0 300 160" fill="none">
      <path className="route" d="M45 120H180a18 18 0 0 0 0-36H115a18 18 0 0 1 0-36H235" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" />
      <circle cx="45" cy="120" r="8" fill="currentColor" stroke="white" strokeWidth="4" />
      <g className="floating">
        <circle cx="150" cy="84" r="17" fill="white" />
        <Check x="141" y="75" size="18" />
        <rect x="209" y="22" width="52" height="52" rx="15" fill="var(--primary)" />
        <Flag x="223" y="36" color="white" />
      </g>
    </svg>
  );
}

export function AutomationVisual() {
  return (
    <svg viewBox="0 0 300 160" fill="none">
      <path className="route" d="M60 80H150C190 80 170 45 205 45H240M150 80C190 80 170 115 205 115H240" stroke="currentColor" strokeWidth="2" strokeDasharray="4 5" />
      <g className="floating">
        <rect x="33" y="57" width="46" height="46" rx="13" fill="white" />
        <PhoneCall x="45" y="69" size="22" />
        <rect x="115" y="51" width="58" height="58" rx="16" fill="var(--primary)" />
        <Workflow x="130" y="66" size="28" color="white" />
        <rect x="217" y="22" width="46" height="46" rx="13" fill="white" />
        <ContactRound x="229" y="34" size="22" />
        <rect x="217" y="92" width="46" height="46" rx="13" fill="white" />
        <CalendarCheck x="229" y="104" size="22" />
      </g>
    </svg>
  );
}

export function TrainingVisual() {
  return (
    <svg viewBox="0 0 300 160" fill="none">
      <g className="floating">
        <path d="M75 26H184Q198 26 198 40V66Q198 80 184 80H88L61 94V40Q61 26 75 26" fill="white" />
        <Sparkles x="77" y="41" />
        <path d="M116 48h60m-60 11h41" stroke="#acc6bc" strokeWidth="5" strokeLinecap="round" />
        <path d="M142 74H226Q240 74 240 88V140L219 128H142Q128 128 128 114V88Q128 74 142 74" fill="var(--primary)" />
        <UserRound x="143" y="89" color="white" />
        <path d="M180 96h42m-42 11h29" stroke="#b4ccc3" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
