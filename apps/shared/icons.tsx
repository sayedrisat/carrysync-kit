import type { CSSProperties } from "react";

import { iconArt, type IconName } from "./icon-art";

interface IconProps {
  size?: number;
  className?: string;
  style?: CSSProperties;
}

/** Joins neighbouring modules into runs, so there are no hairline gaps between them. */
function modulePath(name: IconName, module: "#" | "o"): string {
  let path = "";

  iconArt[name].forEach((row, y) => {
    for (const run of row.matchAll(module === "#" ? /#+/g : /o+/g)) {
      path += `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`;
    }
  });

  return path;
}

const paths = new Map<IconName, { main: string; accent: string }>();

function pathsFor(name: IconName) {
  let entry = paths.get(name);

  if (!entry) {
    entry = { main: modulePath(name, "#"), accent: modulePath(name, "o") };
    paths.set(name, entry);
  }

  return entry;
}

export function Icon({ name, size = 20, className = "", style }: IconProps & { name: IconName }) {
  const { main, accent } = pathsFor(name);
  // Multiples of 5 keep every module on whole device pixels on phone screens.
  const pixels = Math.max(10, Math.round(size / 5) * 5);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 10"
      width={pixels}
      height={pixels}
      fill="currentColor"
      className={`cs-icon ${className}`}
      style={style}
    >
      <path d={main} />
      {accent && <path d={accent} className="cs-icon-accent" />}
    </svg>
  );
}

/** A large icon whose modules fly into place one by one. For empty and success states. */
export function AssembledIcon({ name, size = 80, className = "" }: IconProps & { name: IconName }) {
  const modules = iconArt[name].flatMap((row, y) =>
    [...row].flatMap((module, x) => (module === "." ? [] : [{ x, y, accent: module === "o" }])),
  );

  return (
    <svg
      aria-hidden="true"
      viewBox="-0.5 -0.5 11 11"
      width={size}
      height={size}
      fill="currentColor"
      className={`cs-assemble ${className}`}
    >
      {modules.map(({ x, y, accent }) => (
        <rect
          key={`${x}-${y}`}
          x={x + 0.04}
          y={y + 0.04}
          width="0.92"
          height="0.92"
          className={accent ? "cs-icon-accent" : undefined}
          // A fixed pseudo-random order: scattered, but identical on every render.
          style={{ animationDelay: `${((x * 37 + y * 61) % 23) * 16}ms` }}
        />
      ))}
    </svg>
  );
}

const icon = (name: IconName) => {
  const Component = (props: IconProps) => <Icon name={name} {...props} />;
  Component.displayName = name;
  return Component;
};

export const Package = icon("Package");
export const Boxes = icon("Boxes");
export const LayoutDashboard = icon("LayoutDashboard");
export const QrCode = icon("QrCode");
export const ScanLine = icon("ScanLine");
export const History = icon("History");
export const Clock3 = icon("Clock3");
export const ArrowLeftRight = icon("ArrowLeftRight");
export const ArrowUpDown = icon("ArrowUpDown");
export const ArrowDownLeft = icon("ArrowDownLeft");
export const ArrowUpRight = icon("ArrowUpRight");
export const ArrowRight = icon("ArrowRight");
export const ArrowDownToLine = icon("ArrowDownToLine");
export const Plus = icon("Plus");
export const Minus = icon("Minus");
export const PlusCircle = icon("PlusCircle");
export const PackagePlus = icon("PackagePlus");
export const X = icon("X");
export const Check = icon("Check");
export const CheckCircle2 = icon("CheckCircle2");
export const CircleOff = icon("CircleOff");
export const AlertTriangle = icon("AlertTriangle");
export const CloudOff = icon("CloudOff");
export const LoaderCircle = icon("LoaderCircle");
export const RefreshCw = icon("RefreshCw");
export const Download = icon("Download");
export const Search = icon("Search");
export const SlidersHorizontal = icon("SlidersHorizontal");
export const List = icon("List");
export const LayoutGrid = icon("LayoutGrid");
export const Menu = icon("Menu");
export const Share2 = icon("Share2");
export const Send = icon("Send");
export const PencilLine = icon("PencilLine");
export const Trash2 = icon("Trash2");
export const Eye = icon("Eye");
export const BookOpen = icon("BookOpen");
export const FileQuestion = icon("FileQuestion");
export const BarChart3 = icon("BarChart3");
export const Users = icon("Users");
export const CalendarDays = icon("CalendarDays");
export const Moon = icon("Moon");
export const Sun = icon("Sun");
