import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";


export function D20() {
  const reduce = useReducedMotion();
  const [value, setValue] = useState<number | null>(null);
  const [spin, setSpin] = useState(0);
  const [rolling, setRolling] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function roll() {
    if (rolling) return;
    const result = Math.floor(Math.random() * 20) + 1;
    if (reduce) {
      setValue(result);
      return;
    }
    setRolling(true);
    setSpin((s) => s + 720);
    timer.current = setTimeout(() => {
      setValue(result);
      setRolling(false);
    }, 800);
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <button onClick={roll} aria-label="Roll a twenty-sided die" className="rounded-2xl">
        <motion.svg
          viewBox="0 0 120 120"
          width="120"
          height="120"
          animate={{ rotate: spin }}
          transition={{ duration: reduce ? 0 : 0.8, ease: "easeOut" }}
          aria-hidden
        >
          <polygon points="60,6 107,33 107,87 60,114 13,87 13,33" fill="#301c14" stroke="#c9a24a" strokeWidth="2.5" />
          <polygon points="60,28 86,73 34,73" fill="none" stroke="#c9a24a" strokeWidth="1.5" />
          <g stroke="#c9a24a" strokeWidth="1.5">
            <line x1="60" y1="28" x2="60" y2="6" />
            <line x1="86" y1="73" x2="107" y2="87" />
            <line x1="34" y1="73" x2="13" y2="87" />
            <line x1="60" y1="28" x2="107" y2="33" />
            <line x1="60" y1="28" x2="13" y2="33" />
            <line x1="86" y1="73" x2="107" y2="33" />
            <line x1="34" y1="73" x2="13" y2="33" />
            <line x1="34" y1="73" x2="60" y2="114" />
            <line x1="86" y1="73" x2="60" y2="114" />
          </g>
          <text x="60" y="68" textAnchor="middle" fontSize="22" fontWeight="700" fill="#f3e4b5">
            {value ?? "20"}
          </text>
        </motion.svg>
      </button>
      <p
        className="rounded-full bg-white/90 px-4 py-1.5 text-sm shadow-sm"
        style={{ color: "var(--muted)" }}
        aria-live="polite"
      >
        {value ? `You rolled ${value}` : "Click to roll"}
      </p>
    </div>
  );
}