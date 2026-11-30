import Link from "next/link";

interface ButtonCreateProps {
  textInput: string;
  url: string;
}

export default function ButtonCreate({ textInput, url }: ButtonCreateProps) {
  return (
    <Link
      href={url}
      className="btn-create font-cinzel text-[13px] uppercase tracking-[2px] whitespace-nowrap"
    >
      <span className="btn-create__icon" aria-hidden>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="h-4 w-4"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
      </span>
      {textInput}
    </Link>
  );
}